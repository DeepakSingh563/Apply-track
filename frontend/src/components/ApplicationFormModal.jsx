import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getApiErrorMessage } from '../services/api';
import { APPLICATION_STATUSES, JOB_TYPES, SOURCE_PLATFORMS, toInputDate } from '../utils/constants';
import { Modal } from './Modal';
import { useToast } from '../context/ToastContext';

const applicationFormSchema = z.object({
  company: z.string().trim().min(1, 'Company name is required').max(150),
  jobTitle: z.string().trim().min(1, 'Job title is required').max(200),
  jobUrl: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https?:\/\//i.test(v), 'URL must start with http:// or https://')
    .optional(),
  jobType: z.string().optional(),
  sourcePlatform: z.string().optional(),
  location: z.string().trim().max(200).optional(),
  salary: z.string().trim().max(120).optional(),
  status: z.enum(['saved', 'applied', 'assessment', 'interview', 'offer', 'rejected', 'withdrawn']),
  deadline: z.string().optional(),
  appliedAt: z.string().optional(),
  followUpDate: z.string().optional(),
  description: z.string().trim().max(20000).optional(),
  notes: z.string().trim().max(10000).optional(),
});

export function ApplicationFormModal({ open, onClose, initialData = null, onSaved, defaultStatus = 'saved' }) {
  const toast = useToast();
  const isEditing = Boolean(initialData?._id);
  const [duplicateApp, setDuplicateApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      company: '',
      jobTitle: '',
      jobUrl: '',
      jobType: 'full-time',
      sourcePlatform: 'LinkedIn',
      location: '',
      salary: '',
      status: defaultStatus,
      deadline: '',
      appliedAt: '',
      followUpDate: '',
      description: '',
      notes: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    setDuplicateApp(null);
    if (initialData) {
      reset({
        company: initialData.company || '',
        jobTitle: initialData.jobTitle || '',
        jobUrl: initialData.jobUrl || '',
        jobType: initialData.jobType || 'full-time',
        sourcePlatform: initialData.sourcePlatform || 'Other',
        location: initialData.location || '',
        salary: initialData.salary || '',
        status: initialData.status || defaultStatus,
        deadline: toInputDate(initialData.deadline),
        appliedAt: toInputDate(initialData.appliedAt),
        followUpDate: toInputDate(initialData.followUpDate),
        description: initialData.description || '',
        notes: initialData.notes || '',
      });
    } else {
      reset({
        company: '',
        jobTitle: '',
        jobUrl: '',
        jobType: 'full-time',
        sourcePlatform: 'LinkedIn',
        location: '',
        salary: '',
        status: defaultStatus,
        deadline: '',
        appliedAt: '',
        followUpDate: '',
        description: '',
        notes: '',
      });
    }
  }, [open, initialData, defaultStatus, reset]);

  const submitForm = async (values, allowDuplicate = false) => {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        deadline: values.deadline ? new Date(values.deadline).toISOString() : null,
        appliedAt: values.appliedAt ? new Date(values.appliedAt).toISOString() : null,
        followUpDate: values.followUpDate ? new Date(values.followUpDate).toISOString() : null,
      };

      let saved;
      if (isEditing) {
        const res = await api.patch(`/applications/${initialData._id}`, payload);
        saved = res.data.data.application;
        toast.success('Application updated');
      } else {
        const res = await api.post('/applications', { ...payload, allowDuplicate });
        saved = res.data.data.application;
        toast.success('Application saved');
      }
      setDuplicateApp(null);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.code === 'DUPLICATE_APPLICATION') {
        setDuplicateApp(err.response.data.data?.existingApplication || null);
      } else {
        toast.error(getApiErrorMessage(err, 'Failed to save application'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Application' : 'Add New Application'}
      description={
        isEditing
          ? 'Update the details for this opportunity.'
          : 'Track a new job or internship opportunity in your workspace.'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit((vals) => submitForm(vals, false))} className="space-y-4">
        {duplicateApp && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <div className="flex-1">
                <p className="font-medium">Possible duplicate detected</p>
                <p className="mt-0.5 text-xs text-amber-800">
                  You already saved <strong>{duplicateApp.jobTitle}</strong> at{' '}
                  <strong>{duplicateApp.company}</strong> ({duplicateApp.status}).
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Link
                    to={`/applications/${duplicateApp._id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-300 hover:bg-amber-100"
                  >
                    Open existing <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleSubmit((vals) => submitForm(vals, true))}
                    disabled={submitting}
                    className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                  >
                    Save anyway
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="app-company">
              Company Name <span className="text-danger">*</span>
            </label>
            <input id="app-company" className="input" placeholder="e.g. Razorpay" {...register('company')} />
            {errors.company && <p className="mt-1 text-xs text-danger">{errors.company.message}</p>}
          </div>
          <div>
            <label className="label" htmlFor="app-title">
              Job Title <span className="text-danger">*</span>
            </label>
            <input
              id="app-title"
              className="input"
              placeholder="e.g. Frontend Developer Intern"
              {...register('jobTitle')}
            />
            {errors.jobTitle && <p className="mt-1 text-xs text-danger">{errors.jobTitle.message}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="app-status">
              Status <span className="text-danger">*</span>
            </label>
            <select id="app-status" className="input" {...register('status')}>
              {APPLICATION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="app-type">
              Job Type
            </label>
            <select id="app-type" className="input" {...register('jobType')}>
              {JOB_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="app-platform">
              Source Platform
            </label>
            <select id="app-platform" className="input" {...register('sourcePlatform')}>
              {SOURCE_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="app-url">
            Job URL
          </label>
          <input
            id="app-url"
            type="url"
            className="input"
            placeholder="https://www.linkedin.com/jobs/view/..."
            {...register('jobUrl')}
          />
          {errors.jobUrl && <p className="mt-1 text-xs text-danger">{errors.jobUrl.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="app-location">
              Location
            </label>
            <input id="app-location" className="input" placeholder="e.g. Bengaluru / Remote" {...register('location')} />
          </div>
          <div>
            <label className="label" htmlFor="app-salary">
              Salary / Stipend
            </label>
            <input id="app-salary" className="input" placeholder="e.g. ₹25,000/month or ₹12 LPA" {...register('salary')} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="app-applied">
              Application Date
            </label>
            <input id="app-applied" type="date" className="input" {...register('appliedAt')} />
          </div>
          <div>
            <label className="label" htmlFor="app-deadline">
              Deadline
            </label>
            <input id="app-deadline" type="date" className="input" {...register('deadline')} />
          </div>
          <div>
            <label className="label" htmlFor="app-followup">
              Follow-up Date
            </label>
            <input id="app-followup" type="date" className="input" {...register('followUpDate')} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="app-description">
            Job Description
          </label>
          <textarea
            id="app-description"
            rows={3}
            className="input resize-y"
            placeholder="Paste key responsibilities and requirements..."
            {...register('description')}
          />
        </div>

        <div>
          <label className="label" htmlFor="app-notes">
            Notes
          </label>
          <textarea
            id="app-notes"
            rows={2}
            className="input resize-y"
            placeholder="Referral contact, resume version used, interview prep notes..."
            {...register('notes')}
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Application'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
