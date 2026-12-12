'use client';

import { useState } from 'react';
import {
  FileSpreadsheet,
  GitPullRequest,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Download,
} from 'lucide-react';
import {
  useCampusOps,
  createDynamicForm,
  deleteDynamicForm,
  submitDynamicFormResponse,
  updateWorkflowStatus,
} from '@/lib/campus-store';
import {
  computeWorkflowMetrics,
  validateDynamicFormSubmission,
  type DynamicFieldType,
  type DynamicFormField,
  type WorkflowItem,
} from '@/lib/campus-ops';
import { useWorkspace } from '@/lib/db';
import { sanitizeCsvCell } from '@/lib/helpers';
import { canBuildForms, canManageAdminApprovals } from '@/lib/roles';
import { useActiveRole } from '@/lib/role-store';

type Tab = 'forms' | 'workflows';

export default function DynamicFormsAndWorkflowsPage() {
  const ops = useCampusOps();
  const workspace = useWorkspace();
  const { role } = useActiveRole();
  const isFormAdmin = canBuildForms(role);
  const canApprove = canManageAdminApprovals(role);
  const [tab, setTab] = useState<Tab>('forms');

  // --- Form Builder State ---
  const [formTitle, setFormTitle] = useState('');
  const [formDept, setFormDept] = useState('Computer Engineering');
  const [formDesc, setFormDesc] = useState('');
  const [draftFields, setDraftFields] = useState<DynamicFormField[]>([
    { id: 'fld-1', label: 'Full Name', type: 'text', required: true },
    { id: 'fld-2', label: 'Roll / PRN Number', type: 'text', required: true },
  ]);
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<DynamicFieldType>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(true);
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [builderError, setBuilderError] = useState<string | null>(null);
  const [builderSuccess, setBuilderSuccess] = useState<string | null>(null);

  // --- Active Form Fill State ---
  const [activeFormId, setActiveFormId] = useState<string>(ops.dynamicForms[0]?.id ?? '');
  const [fillValues, setFillValues] = useState<Record<string, string | boolean>>({});
  const [fillErrors, setFillErrors] = useState<Record<string, string>>({});
  const [fillSuccess, setFillSuccess] = useState<string | null>(null);
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [showAllSubs, setShowAllSubs] = useState(false);

  // --- Workflow Filters ---
  const [wfFilter, setWfFilter] = useState<'All' | WorkflowItem['status']>('All');

  const activeForm = ops.dynamicForms.find((f) => f.id === activeFormId) ?? ops.dynamicForms[0];
  const wfMetrics = computeWorkflowMetrics(ops.workflows);
  const filteredWorkflows =
    wfFilter === 'All' ? ops.workflows : ops.workflows.filter((w) => w.status === wfFilter);

  const handleAddField = () => {
    setBuilderError(null);
    if (!newFieldLabel.trim()) {
      setBuilderError('Enter a field label before adding a field.');
      return;
    }
    const parsedOptions =
      newFieldType === 'select'
        ? newFieldOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;
    if (newFieldType === 'select' && (!parsedOptions || parsedOptions.length === 0)) {
      setBuilderError('Dropdown fields require at least one comma-separated option.');
      return;
    }
    const field: DynamicFormField = {
      id: `fld-${Date.now()}`,
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired,
      options: parsedOptions,
    };
    setDraftFields((prev) => [...prev, field]);
    setNewFieldLabel('');
    setNewFieldOptions('');
  };

  const handleCreateForm = (e: React.FormEvent) => {
    e.preventDefault();
    setBuilderError(null);
    if (!formTitle.trim()) {
      setBuilderError('Enter a title for the form.');
      return;
    }
    if (draftFields.length === 0) {
      setBuilderError('Add at least one field before publishing a form.');
      return;
    }
    const newFormId = createDynamicForm({
      title: formTitle.trim(),
      department: formDept.trim() || 'Administration',
      description: formDesc.trim() || 'Custom institutional intake form.',
      fields: draftFields,
    });
    setActiveFormId(newFormId);
    setFillValues({});
    setFillErrors({});
    setBuilderSuccess(`Published "${formTitle.trim()}" — now active in the form preview.`);
    setTimeout(() => setBuilderSuccess(null), 4000);
    setFormTitle('');
    setFormDesc('');
    setDraftFields([{ id: `fld-${Date.now()}`, label: 'Student Name', type: 'text', required: true }]);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForm) return;
    const validation = validateDynamicFormSubmission(activeForm.fields, fillValues);
    if (!validation.valid) {
      setFillErrors(validation.errors);
      return;
    }
    setFillErrors({});
    submitDynamicFormResponse({
      formId: activeForm.id,
      formTitle: activeForm.title,
      submittedBy: workspace.profile.name,
      values: fillValues,
    });
    setFillValues({});
    setFillSuccess(`Response submitted for "${activeForm.title}" and routed to Workflow Approvals.`);
    setTimeout(() => setFillSuccess(null), 4500);
  };

  const exportSubmissionsCsv = () => {
    const header = ['Submission ID', 'Form Title', 'Submitted By', 'Date', 'Payload'];
    const rows = ops.formSubmissions.map((s) => [
      sanitizeCsvCell(s.id),
      sanitizeCsvCell(s.formTitle),
      sanitizeCsvCell(s.submittedBy),
      sanitizeCsvCell(s.submittedAt),
      sanitizeCsvCell(JSON.stringify(s.values)),
    ]);
    const csv = [header.map(sanitizeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smartnexus-form-submissions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              No-Code Intake &amp; Approval Automation
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
              {isFormAdmin ? 'Dynamic Form Builder & Workflow Engine' : 'Campus Forms & My Requests'}
            </h1>
            <p className="text-slate-600 mt-1 text-sm">
              {isFormAdmin
                ? 'Build custom department forms, collect validated student submissions, and process multi-stage institutional approvals.'
                : 'Fill out official department forms and track real-time approval status across campus offices.'}
            </p>
          </div>

          <div className="inline-flex flex-wrap max-w-full rounded-lg border border-slate-200 bg-white p-1 self-start">
            <button
              type="button"
              onClick={() => setTab('forms')}
              className={`cursor-pointer px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'forms' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isFormAdmin ? `Dynamic Form Builder (${ops.dynamicForms.length})` : `Campus Forms (${ops.dynamicForms.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('workflows')}
              className={`cursor-pointer px-3.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'workflows' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {canApprove ? `Workflow Approvals (${wfMetrics.pending} pending)` : `My Request Status (${wfMetrics.pending} pending)`}
            </button>
          </div>
        </header>

        {tab === 'forms' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Create Custom Dynamic Form (College Admin / Super Admin only) */}
              {isFormAdmin && (
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4 self-start">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-blue-600" />
                    <h2 className="text-base font-bold text-slate-900">Create Dynamic Form</h2>
                  </div>
                <form onSubmit={handleCreateForm} className="space-y-3.5">
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Form Title (e.g. Hackathon OD Request)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    placeholder="Department"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    type="text"
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder="Short Description"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />

                  {/* Field Builder */}
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700">Form Schema Fields ({draftFields.length})</p>
                    <div className="space-y-1.5">
                      {draftFields.map((f) => (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs"
                        >
                          <span>
                            <strong className="text-slate-800">{f.label}</strong>{' '}
                            <span className="font-mono text-slate-500">
                              ({f.type}
                              {f.required ? '*' : ''})
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setDraftFields((prev) => prev.filter((item) => item.id !== f.id))}
                            aria-label={`Remove ${f.label}`}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <input
                        type="text"
                        value={newFieldLabel}
                        onChange={(e) => setNewFieldLabel(e.target.value)}
                        placeholder="New field label (e.g. Event Date)"
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex items-center gap-2">
                        <select
                          value={newFieldType}
                          onChange={(e) => setNewFieldType(e.target.value as DynamicFieldType)}
                          className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="text">Short Text</option>
                          <option value="textarea">Long Text</option>
                          <option value="number">Number</option>
                          <option value="date">Date</option>
                          <option value="select">Dropdown</option>
                          <option value="checkbox">Checkbox</option>
                        </select>
                        <label className="flex items-center gap-1 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={newFieldRequired}
                            onChange={(e) => setNewFieldRequired(e.target.checked)}
                          />
                          Req
                        </label>
                        <button
                          type="button"
                          onClick={handleAddField}
                          className="px-2.5 py-1.5 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800"
                        >
                          Add Field
                        </button>
                      </div>
                      {newFieldType === 'select' && (
                        <input
                          type="text"
                          value={newFieldOptions}
                          onChange={(e) => setNewFieldOptions(e.target.value)}
                          placeholder="Comma-separated options (e.g. Option A, Option B)"
                          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                      )}
                    </div>
                  </div>

                  {builderError && (
                    <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-medium text-rose-800">
                      {builderError}
                    </div>
                  )}
                  {builderSuccess && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800">
                      {builderSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors"
                  >
                    <Plus className="h-4 w-4" /> Publish Dynamic Form
                  </button>
                </form>
              </div>
              )}

              {/* Right: Select & Fill Published Form */}
              <div className={`${isFormAdmin ? 'lg:col-span-7' : 'lg:col-span-12'} space-y-5`}>
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">Published Campus Forms</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {ops.dynamicForms.map((f) => (
                        <div key={f.id} className="inline-flex items-center rounded-lg overflow-hidden border border-slate-200">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFormId(f.id);
                              setFillValues({});
                              setFillErrors({});
                            }}
                            className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                              activeForm?.id === f.id
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {f.title}
                          </button>
                          {isFormAdmin && ops.dynamicForms.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deleteDynamicForm(f.id)}
                              aria-label={`Delete ${f.title}`}
                              className="px-2 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border-l border-slate-200 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {fillSuccess && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                      {fillSuccess}
                    </div>
                  )}

                  {activeForm && (
                    <form onSubmit={handleSubmitForm} className="space-y-4 pt-2 border-t border-slate-100">
                      <div>
                        <p className="text-xs font-semibold text-blue-700">{activeForm.department}</p>
                        <h3 className="text-lg font-bold text-slate-900">{activeForm.title}</h3>
                        <p className="text-xs text-slate-600 mt-0.5">{activeForm.description}</p>
                      </div>

                      {activeForm.fields.map((field) => {
                        const val = fillValues[field.id];
                        const err = fillErrors[field.id];
                        return (
                          <div key={field.id}>
                            {field.type === 'checkbox' ? (
                              <label className="flex items-center gap-2 text-sm text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={val === true}
                                  onChange={(e) =>
                                    setFillValues((prev) => ({ ...prev, [field.id]: e.target.checked }))
                                  }
                                  className="rounded border-slate-300"
                                />
                                <span>
                                  {field.label} {field.required && <span className="text-rose-600">*</span>}
                                </span>
                              </label>
                            ) : (
                              <>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                  {field.label} {field.required && <span className="text-rose-600">*</span>}
                                </label>
                                {field.type === 'textarea' ? (
                                  <textarea
                                    rows={2}
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) =>
                                      setFillValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                ) : field.type === 'select' ? (
                                  <select
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) =>
                                      setFillValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  >
                                    <option value="">Select an option…</option>
                                    {(field.options ?? []).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type={field.type === 'date' ? 'date' : field.type === 'number' ? 'number' : 'text'}
                                    value={typeof val === 'string' ? val : ''}
                                    onChange={(e) =>
                                      setFillValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                  />
                                )}
                              </>
                            )}
                            {err && <p className="text-xs text-rose-600 mt-1">{err}</p>}
                          </div>
                        );
                      })}

                      <button
                        type="submit"
                        className="rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-white transition-colors"
                      >
                        Submit Form Response
                      </button>
                    </form>
                  )}
                </div>

                {/* Recent Submissions Table */}
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900">
                      Submitted Responses ({ops.formSubmissions.length})
                    </h2>
                    {isFormAdmin && (
                      <button
                        type="button"
                        onClick={exportSubmissionsCsv}
                        className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" /> Export CSV
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-200">
                    {(showAllSubs ? ops.formSubmissions : ops.formSubmissions.slice(0, 6)).map((sub) => {
                      const formDef = ops.dynamicForms.find((f) => f.id === sub.formId);
                      const isExpanded = expandedSubId === sub.id;
                      const entries = Object.entries(sub.values);
                      return (
                        <div key={sub.id} className="px-5 py-3 text-xs space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <p className="font-semibold text-slate-900">{sub.formTitle}</p>
                              <p className="text-slate-500">
                                By {sub.submittedBy} · <span className="font-mono">{sub.submittedAt}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                              className="font-mono text-blue-600 hover:underline text-left sm:text-right shrink-0"
                            >
                              {isExpanded ? 'Hide details' : `Inspect ${entries.length} fields`}
                            </button>
                          </div>
                          {isExpanded && (
                            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {entries.map(([key, val]) => {
                                const label = formDef?.fields.find((f) => f.id === key)?.label ?? key;
                                return (
                                  <div key={key}>
                                    <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                                    <p className="text-xs text-slate-900 break-words">
                                      {typeof val === 'boolean' ? (val ? 'Yes' : 'No') : String(val || '—')}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {ops.formSubmissions.length === 0 && (
                      <p className="p-6 text-xs text-slate-500 text-center">No form responses submitted yet.</p>
                    )}
                  </div>
                  {ops.formSubmissions.length > 6 && (
                    <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50 text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllSubs((prev) => !prev)}
                        className="text-xs font-semibold text-blue-600 hover:underline"
                      >
                        {showAllSubs
                          ? 'Show fewer responses'
                          : `Show all ${ops.formSubmissions.length} responses`}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: WORKFLOW & APPROVAL ENGINE */
          <div className="space-y-6">
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">Total Requests</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">{wfMetrics.total}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">Pending Review</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">{wfMetrics.pending}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">Approved</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">{wfMetrics.approved}</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">Approval Rate</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                  {wfMetrics.approvalRate}%
                </p>
              </div>
            </section>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <GitPullRequest className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">Institutional Workflow Queue</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(['All', 'Pending', 'Approved', 'Changes Requested', 'Rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setWfFilter(status)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        wfFilter === status
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-slate-200">
                {filteredWorkflows.map((wf) => (
                  <div key={wf.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">{wf.module}</span>
                        <span>·</span>
                        <span>{wf.department}</span>
                        <span>·</span>
                        <span className="font-mono">{wf.submittedAt}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{wf.title}</h3>
                      <p className="text-xs text-slate-600">
                        Requester: {wf.requester} {wf.notes ? `— ${wf.notes}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-semibold ${canApprove ? 'mr-2' : ''} ${
                          wf.status === 'Approved'
                            ? 'text-emerald-700'
                            : wf.status === 'Pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {wf.status}
                      </span>
                      {canApprove && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateWorkflowStatus(wf.id, 'Approved')}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-xs font-semibold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWorkflowStatus(wf.id, 'Changes Requested')}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => updateWorkflowStatus(wf.id, 'Rejected')}
                            className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 text-xs font-semibold"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {filteredWorkflows.length === 0 && (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No workflow items match this filter.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
