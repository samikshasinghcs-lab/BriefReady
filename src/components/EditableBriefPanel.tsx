import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crosshair,
  Eye,
  Lock,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import type {
  BriefField,
  BriefFieldKey,
  DeliverableChecklistItem,
  Provenance,
  RankedQuestion,
} from '../engine/types';
import {
  formatClientQuestions,
  formatDeliverablesChecklist,
  formatFullPackage,
  formatMarkdownBrief,
} from '../engine/exporters';

interface EditableBriefPanelProps {
  rawInput: string;
  fields: Record<BriefFieldKey, BriefField>;
  checklist: DeliverableChecklistItem[];
  questions: RankedQuestion[];
  lockedNotice: {
    fieldKey: BriefFieldKey;
    fieldLabel: string;
    attemptedReply: string;
  } | null;
  onDismissLockedNotice: () => void;
  onEditField: (key: BriefFieldKey, newValue: string) => void;
  onUnlockField: (key: BriefFieldKey) => void;
  onToggleChecklistItem: (id: string) => void;
  onJumpToFieldSpan: (field: BriefField) => void;
  onCopy: (kind: 'brief' | 'checklist' | 'questions' | 'full', text: string) => void;
  copiedKey: string | null;
}

const FIELD_ORDER: BriefFieldKey[] = [
  'deliverableType',
  'pagesOrScope',
  'coreFeatures',
  'contentOwnership',
  'timeline',
  'definitionOfDone',
  'exclusions',
  'styleDirection',
];

function getProvenanceStyle(provenance: Provenance): {
  label: string;
  className: string;
} {
  switch (provenance) {
    case 'QUOTE_VERIFIED':
      return {
        label: 'QUOTE_VERIFIED',
        className: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      };
    case 'CLIENT_REPLY':
      return {
        label: 'CLIENT_REPLY',
        className: 'text-blue-800 bg-blue-50 border-blue-200',
      };
    case 'USER_EDITED':
      return {
        label: 'USER_EDITED',
        className: 'text-indigo-800 bg-indigo-50 border-indigo-200',
      };
    case 'UNRESOLVED':
      return {
        label: 'UNRESOLVED',
        className: 'text-slate-600 bg-slate-100 border-slate-200',
      };
  }
}

export function EditableBriefPanel({
  rawInput,
  fields,
  checklist,
  questions,
  lockedNotice,
  onDismissLockedNotice,
  onEditField,
  onUnlockField,
  onToggleChecklistItem,
  onJumpToFieldSpan,
  onCopy,
  copiedKey,
}: EditableBriefPanelProps) {
  const [editingKey, setEditingKey] = useState<BriefFieldKey | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [previewTab, setPreviewTab] = useState<'none' | 'brief' | 'checklist' | 'questions' | 'full'>('none');

  const startEditing = (field: BriefField) => {
    setEditingKey(field.key);
    setEditDraft(
      field.value === field.defaultPlaceholder ? '' : field.value
    );
  };

  const commitEdit = (key: BriefFieldKey) => {
    const trimmed = editDraft.trim();
    if (trimmed.length > 0) {
      onEditField(key, trimmed);
    }
    setEditingKey(null);
    setEditDraft('');
  };

  const cancelEdit = () => {
    setEditingKey(null);
    setEditDraft('');
  };

  const scopeChecklist = checklist.filter((c) => c.status !== 'EXCLUDED');
  const excludedChecklist = checklist.filter((c) => c.status === 'EXCLUDED');
  const completedCount = scopeChecklist.filter((c) => c.checked).length;

  const previewContent =
    previewTab === 'brief'
      ? formatMarkdownBrief(fields)
      : previewTab === 'checklist'
      ? formatDeliverablesChecklist(checklist)
      : previewTab === 'questions'
      ? formatClientQuestions(questions)
      : previewTab === 'full'
      ? formatFullPackage(rawInput, fields, checklist, questions)
      : '';

  return (
    <section
      id="brief"
      aria-label="Editable Project Brief and Deliverables Checklist"
      className="bg-white border border-slate-200 rounded-lg"
    >
      {/* Header + Export Copy Bar */}
      <div className="px-4 py-3 border-b border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Editable Project Brief &amp; Deliverables Checklist
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unresolved fields default strictly to <span className="font-mono text-slate-700">To be confirmed</span>. Manual edits lock with <span className="font-mono text-slate-700">USER_EDITED</span> provenance.
            </p>
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-900">
              {completedCount}/{scopeChecklist.length}
            </span>{' '}
            deliverable pillars ready
          </div>
        </div>

        {/* One-Click Copy Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopy('brief', formatMarkdownBrief(fields))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'brief' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            )}
            {copiedKey === 'brief' ? 'Copied Brief' : 'Copy Markdown Brief'}
          </button>

          <button
            type="button"
            onClick={() =>
              onCopy('checklist', formatDeliverablesChecklist(checklist))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'checklist' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            )}
            {copiedKey === 'checklist' ? 'Copied Checklist' : 'Copy Checklist'}
          </button>

          <button
            type="button"
            onClick={() =>
              onCopy('questions', formatClientQuestions(questions))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'questions' ? (
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            )}
            {copiedKey === 'questions' ? 'Copied Questions' : 'Copy Questions'}
          </button>

          <button
            type="button"
            onClick={() =>
              onCopy(
                'full',
                formatFullPackage(rawInput, fields, checklist, questions)
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'full' ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
            )}
            {copiedKey === 'full' ? 'Copied Full Package' : 'Copy Full Package'}
          </button>

          <button
            type="button"
            onClick={() =>
              setPreviewTab((prev) => (prev === 'none' ? 'full' : 'none'))
            }
            className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            {previewTab === 'none' ? 'Preview Export' : 'Hide Preview'}
          </button>
        </div>
      </div>

      {/* Provenance Lock Guard Notification */}
      {lockedNotice && (
        <div
          role="alert"
          className="mx-4 mt-3 px-3.5 py-2.5 bg-amber-50 border border-amber-300 rounded-md flex flex-wrap items-start justify-between gap-2 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Provenance Lock Preserved — "{lockedNotice.fieldLabel}" was not overwritten
              </p>
              <p className="mt-0.5 text-amber-900">
                Attempted client reply <span className="font-mono">"{lockedNotice.attemptedReply}"</span> was blocked because this field is locked as <span className="font-mono">USER_EDITED</span>. Unlock the field or edit manually to adopt it.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissLockedNotice}
            className="text-amber-800 hover:text-amber-950 font-medium underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible Markdown Export Preview */}
      {previewTab !== 'none' && (
        <div className="mx-4 mt-3 border border-slate-200 rounded-md bg-slate-50">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200">
            <div className="flex items-center gap-1">
              {(['full', 'brief', 'checklist', 'questions'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPreviewTab(t)}
                  className={`px-2 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                    previewTab === t
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-500">
              Plain-text Markdown output (safe text rendering)
            </span>
          </div>
          <pre className="p-3 text-xs font-mono text-slate-800 overflow-x-auto max-h-64 whitespace-pre-wrap break-words">
            {previewContent}
          </pre>
        </div>
      )}

      {/* Editable Brief Fields */}
      <div className="divide-y divide-slate-200 mt-1">
        {FIELD_ORDER.map((key) => {
          const field = fields[key];
          const isEditing = editingKey === key;
          const provStyle = getProvenanceStyle(field.provenance);
          const isUnresolved = field.value === field.defaultPlaceholder;

          return (
            <div
              key={field.key}
              className="px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-start hover:bg-slate-50/60 transition-colors"
            >
              {/* Field Label & Provenance */}
              <div className="md:col-span-4 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-900">
                    {field.label}
                  </span>
                  {field.locked && (
                    <Lock
                      className="w-3 h-3 text-indigo-700 shrink-0"
                      aria-label="Locked by manual user edit"
                    />
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-block font-mono text-[10px] font-medium px-1.5 py-0.5 rounded-[3px] border ${provStyle.className}`}
                  >
                    {provStyle.label}
                  </span>
                  {field.sourceSpan && (
                    <button
                      type="button"
                      onClick={() => onJumpToFieldSpan(field)}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-blue-700 hover:text-blue-900 tabular-nums cursor-pointer"
                      title="Highlight verbatim quote in source viewer"
                    >
                      <Crosshair className="w-3 h-3" aria-hidden="true" />
                      [{field.sourceSpan[0]}, {field.sourceSpan[1]})
                    </button>
                  )}
                </div>
              </div>

              {/* Field Value or Inline Editor */}
              <div className="md:col-span-8">
                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                          commitEdit(field.key);
                        } else if (e.key === 'Escape') {
                          cancelEdit();
                        }
                      }}
                      autoFocus
                      placeholder={`Enter confirmed ${field.label.toLowerCase()}...`}
                      className="w-full text-sm px-2.5 py-1.5 bg-white border border-blue-500 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => commitEdit(field.key)}
                        className="px-3 py-1 text-xs font-medium text-white bg-blue-700 rounded hover:bg-blue-800 transition-colors cursor-pointer"
                      >
                        Save &amp; Lock Edit
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-sm break-words ${
                          isUnresolved
                            ? 'text-slate-500 italic'
                            : 'text-slate-900 font-medium'
                        }`}
                      >
                        {field.value}
                      </p>

                      {field.previousValue && field.provenance === 'CLIENT_REPLY' && (
                        <p className="text-[11px] text-blue-700">
                          Updated from reply (previously: "{field.previousValue}")
                        </p>
                      )}

                      {field.conflictWarning && (
                        <p className="text-xs text-red-700 flex items-start gap-1.5">
                          <AlertTriangle
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{field.conflictWarning}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditing(field)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        Edit
                      </button>
                      {field.locked && (
                        <button
                          type="button"
                          onClick={() => onUnlockField(field.key)}
                          title="Unlock manual edit and restore audited value"
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 rounded transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Unlock
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Deliverables & Readiness Checklist */}
      <div className="border-t border-slate-200 px-4 py-4 bg-slate-50/50 rounded-b-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-xs font-semibold text-slate-900">
            Kickoff Deliverables &amp; Readiness Checklist
          </h3>
          <span className="text-xs text-slate-500 tabular-nums">
            {completedCount} of {scopeChecklist.length} core items verified
          </span>
        </div>

        <ul className="space-y-1.5">
          {scopeChecklist.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 py-1.5 px-2.5 bg-white border border-slate-200 rounded-md"
            >
              <label className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggleChecklistItem(item.id)}
                  className="mt-0.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer"
                />
                <span className={item.checked ? 'text-slate-900 font-medium' : 'text-slate-600'}>
                  {item.label}
                </span>
              </label>

              <div className="flex items-center gap-2 text-[11px] shrink-0">
                <span
                  className={
                    item.status === 'READY'
                      ? 'text-emerald-700 font-medium'
                      : item.status === 'CONFLICT'
                      ? 'text-red-700 font-semibold'
                      : 'text-amber-700 font-medium'
                  }
                >
                  {item.status === 'READY'
                    ? 'Ready'
                    : item.status === 'CONFLICT'
                    ? 'Conflict'
                    : 'Pending'}
                </span>
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-500">{item.provenance}</span>
              </div>
            </li>
          ))}
        </ul>

        {excludedChecklist.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-200">
            <p className="text-xs font-semibold text-slate-700 mb-1.5">
              Confirmed Out-of-Scope Guardrails
            </p>
            <ul className="space-y-1">
              {excludedChecklist.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-md text-slate-700"
                >
                  <span>{ex.label}</span>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {ex.provenance}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
