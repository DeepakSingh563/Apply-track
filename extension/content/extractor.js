/**
 * Best-effort job information extractor executed on-demand via chrome.scripting.executeScript
 * when the user opens the ApplyTrack popup.
 *
 * Extraction order:
 * 1. Structured JSON-LD (schema.org JobPosting)
 * 2. Platform-specific adapters (LinkedIn, Internshala, Naukri, Wellfound)
 * 3. Generic DOM / OpenGraph meta fallback
 *
 * Returns an editable draft object; nothing is transmitted to the backend until the user clicks Save.
 */
export function extractJobDataFromPage() {
  const text = (el) => (el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const meta = (selector) => document.querySelector(selector)?.getAttribute('content')?.trim() || '';
  const firstText = (selectors) => {
    for (const sel of selectors) {
      const val = text(document.querySelector(sel));
      if (val) return val;
    }
    return '';
  };

  const url = window.location.href;
  const host = window.location.hostname.toLowerCase();

  function detectPlatform() {
    if (host.includes('linkedin.com')) return 'LinkedIn';
    if (host.includes('internshala.com')) return 'Internshala';
    if (host.includes('naukri.com')) return 'Naukri';
    if (host.includes('wellfound.com') || host.includes('angel.co')) return 'Wellfound';
    return 'Company Website';
  }

  function stripHtml(html) {
    if (!html || typeof html !== 'string') return '';
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return (temp.innerText || temp.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
  }

  function inferJobType(raw) {
    const str = (raw || '').toLowerCase();
    if (str.includes('intern')) return 'internship';
    if (str.includes('part-time') || str.includes('part time')) return 'part-time';
    if (str.includes('contract')) return 'contract';
    if (str.includes('freelance')) return 'freelance';
    return 'full-time';
  }

  function extractFromJsonLd() {
    const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
    for (const script of scripts) {
      let parsed;
      try {
        parsed = JSON.parse(script.textContent || '');
      } catch {
        continue;
      }

      const nodes = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
        ? parsed['@graph']
        : [parsed];

      for (const node of nodes) {
        const types = Array.isArray(node?.['@type']) ? node['@type'] : [node?.['@type']];
        if (!types.includes('JobPosting')) continue;

        let location = '';
        const locNode = Array.isArray(node.jobLocation) ? node.jobLocation[0] : node.jobLocation;
        if (locNode?.address) {
          const addr = locNode.address;
          location = [addr.addressLocality, addr.addressRegion, addr.addressCountry]
            .filter(Boolean)
            .join(', ');
        } else if (node.jobLocationType === 'TELECOMMUTE') {
          location = 'Remote';
        }

        let salary = '';
        if (node.baseSalary?.value) {
          const val = node.baseSalary.value;
          const currency = node.baseSalary.currency || '';
          if (val.minValue || val.maxValue) {
            salary = `${currency} ${val.minValue || ''}${val.maxValue ? ` - ${val.maxValue}` : ''}`.trim();
          } else if (val.value) {
            salary = `${currency} ${val.value}`.trim();
          }
        }

        return {
          jobTitle: (node.title || '').trim(),
          company: (node.hiringOrganization?.name || '').trim(),
          location,
          salary,
          description: stripHtml(node.description || '').slice(0, 6000),
          jobType: inferJobType(
            Array.isArray(node.employmentType) ? node.employmentType.join(' ') : node.employmentType || node.title
          ),
          extractionMethod: 'JSON-LD structured data',
        };
      }
    }
    return null;
  }

  function extractLinkedIn() {
    const jobTitle = firstText([
      '.job-details-jobs-unified-top-card__job-title h1',
      '.job-details-jobs-unified-top-card__job-title',
      '.top-card-layout__title',
      'h1.t-24',
      'h1',
    ]);
    const company = firstText([
      '.job-details-jobs-unified-top-card__company-name a',
      '.job-details-jobs-unified-top-card__company-name',
      '.topcard__org-name-link',
      '.topcard__flavor',
    ]);
    const location = firstText([
      '.job-details-jobs-unified-top-card__primary-description-container .tvm__text',
      '.job-details-jobs-unified-top-card__bullet',
      '.topcard__flavor--bullet',
    ]);
    const description = firstText([
      '.jobs-description-content__text',
      '#job-details',
      '.show-more-less-html__markup',
    ]);
    return {
      jobTitle,
      company,
      location,
      salary: '',
      description: description.slice(0, 6000),
      jobType: inferJobType(jobTitle),
      extractionMethod: 'LinkedIn adapter',
    };
  }

  function extractInternshala() {
    const jobTitle = firstText([
      '.profile_on_detail_page',
      '.heading_4_5.profile',
      'h1.heading_2_4',
      'h1',
    ]);
    const company = firstText([
      '.company_name a',
      '.company_name',
      '.heading_6.company_name',
    ]);
    const location = firstText([
      '#location_names a',
      '#location_names',
      '.location_link',
    ]);
    const salary = firstText([
      '.stipend',
      '.salary .item_body',
    ]);
    const description = firstText([
      '.internship_details',
      '.text-container',
    ]);
    return {
      jobTitle,
      company,
      location,
      salary,
      description: description.slice(0, 6000),
      jobType: host.includes('internshala') && url.includes('internship') ? 'internship' : inferJobType(jobTitle),
      extractionMethod: 'Internshala adapter',
    };
  }

  function extractNaukri() {
    const jobTitle = firstText([
      'h1.styles_jd-header-title__rZwM1',
      'h1.jd-header-title',
      'h1',
    ]);
    const company = firstText([
      '.styles_jd-header-comp-name__MvqAI a',
      '.jd-header-comp-name a',
      '.jd-header-comp-name',
    ]);
    const location = firstText([
      '.styles_jhc__loc___Du2H a',
      '.styles_jhc__loc___Du2H',
      '.loc .locWdth',
    ]);
    const salary = firstText([
      '.styles_jhc__salary__jdfEC',
      '.salary span',
    ]);
    const description = firstText([
      '.styles_JDC__dang-inner-html__h0K4t',
      '.job-desc',
    ]);
    return {
      jobTitle,
      company,
      location,
      salary,
      description: description.slice(0, 6000),
      jobType: inferJobType(jobTitle),
      extractionMethod: 'Naukri adapter',
    };
  }

  function extractWellfound() {
    const jobTitle = firstText([
      'h1',
      '[data-test="JobTitle"]',
    ]);
    const company = firstText([
      'a[href*="/company/"] h2',
      'a[href*="/company/"]',
      '[data-test="StartupLink"]',
    ]);
    const location = firstText([
      '[data-test="JobLocation"]',
      'span.text-dark-aa',
    ]);
    const description = firstText([
      '[data-test="JobDescription"]',
      'main section',
    ]);
    return {
      jobTitle,
      company,
      location,
      salary: '',
      description: description.slice(0, 6000),
      jobType: inferJobType(jobTitle),
      extractionMethod: 'Wellfound adapter',
    };
  }

  function extractGeneric() {
    const jobTitle = firstText(['h1']) || meta('meta[property="og:title"]') || document.title || '';
    const company =
      meta('meta[property="og:site_name"]') ||
      firstText(['[class*="company" i]', '[data-company]', '[itemprop="hiringOrganization"]']) ||
      '';
    const location = firstText(['[class*="location" i]', '[itemprop="jobLocation"]']) || '';
    const description =
      firstText(['[class*="job-description" i]', '[id*="job-description" i]', '[itemprop="description"]']) ||
      meta('meta[name="description"]') ||
      meta('meta[property="og:description"]') ||
      '';
    return {
      jobTitle: jobTitle.slice(0, 180),
      company: company.slice(0, 120),
      location: location.slice(0, 120),
      salary: '',
      description: description.slice(0, 4000),
      jobType: inferJobType(jobTitle),
      extractionMethod: 'Generic page fallback',
    };
  }

  const sourcePlatform = detectPlatform();
  const structured = extractFromJsonLd();

  let adapter = null;
  if (sourcePlatform === 'LinkedIn') adapter = extractLinkedIn();
  else if (sourcePlatform === 'Internshala') adapter = extractInternshala();
  else if (sourcePlatform === 'Naukri') adapter = extractNaukri();
  else if (sourcePlatform === 'Wellfound') adapter = extractWellfound();

  const generic = extractGeneric();

  // Merge in priority order: JSON-LD -> platform adapter -> generic fallback
  const merged = {
    jobTitle: structured?.jobTitle || adapter?.jobTitle || generic.jobTitle || '',
    company: structured?.company || adapter?.company || generic.company || '',
    location: structured?.location || adapter?.location || generic.location || '',
    salary: structured?.salary || adapter?.salary || generic.salary || '',
    description: structured?.description || adapter?.description || generic.description || '',
    jobType: structured?.jobType || adapter?.jobType || generic.jobType || 'full-time',
    sourcePlatform,
    jobUrl: url,
    extractionMethod: structured
      ? structured.extractionMethod
      : adapter && (adapter.jobTitle || adapter.company)
      ? adapter.extractionMethod
      : generic.extractionMethod,
  };

  return merged;
}
