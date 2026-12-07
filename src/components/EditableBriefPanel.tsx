import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Check,
  Copy,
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

function getProvenanceTone(provenance: Provenance): {
  label: string;
  textClass: string;
} {
  switch (provenance) {
    case 'QUOTE_VERIFIED':
      return {
        label: 'QUOTE_VERIFIED',
        textClass: 'text-[#84C49B]',
      };
    case 'CLIENT_REPLY':
      return {
        label: 'CLIENT_REPLY',
        textClass: 'text-[#D4CFC4]',
      };
    case 'USER_EDITED':
      return {
        label: 'USER_EDITED',
        textClass: 'text-[#B5B9D6]',
      };
    case 'UNRESOLVED':
      return {
        label: 'UNRESOLVED',
        textClass: 'text-[#7D7A74]',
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
      className="space-y-5"
    >
      {/* Editorial Section Header + Export Bar */}
      <div className="space-y-4 pb-4 border-b border-[#26262C]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-[11px] font-medium tracking-wider text-[#B9B4A9] tabular-nums">
                05
              </span>
              <h2 className="font-editorial text-2xl font-normal tracking-tight text-[#EAE7E0]">
                Project Brief &amp; Deliverables
              </h2>
            </div>
            <p className="text-xs text-[#8F8C85]">
              Unsettled slots remain strictly{' '}
              <span className="font-mono text-[#EAE7E0]">To be confirmed</span>. Manual edits lock with{' '}
              <span className="font-mono text-[#B5B9D6]">USER_EDITED</span> provenance.
            </p>
          </div>

          <div className="text-xs text-[#A6A39C] tabular-nums">
            <span className="font-mono font-semibold text-[#EAE7E0]">
              {completedCount}/{scopeChecklist.length}
            </span>{' '}
            deliverable pillars ready
          </div>
        </div>

        {/* One-Click Export Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopy('brief', formatMarkdownBrief(fields))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161A] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'brief' ? (
              <Check className="w-3.5 h-3.5 text-[#84C49B]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#8F8C85]" aria-hidden="true" />
            )}
            {copiedKey === 'brief' ? 'Copied Brief' : 'Copy Markdown Brief'}
          </button>

          <button
            type="button"
            onClick={() =>
              onCopy('checklist', formatDeliverablesChecklist(checklist))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161A] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'checklist' ? (
              <Check className="w-3.5 h-3.5 text-[#84C49B]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#8F8C85]" aria-hidden="true" />
            )}
            {copiedKey === 'checklist' ? 'Copied Checklist' : 'Copy Checklist'}
          </button>

          <button
            type="button"
            onClick={() =>
              onCopy('questions', formatClientQuestions(questions))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE7E0] bg-[#16161A] border border-[#34343D] rounded hover:border-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'questions' ? (
              <Check className="w-3.5 h-3.5 text-[#84C49B]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#8F8C85]" aria-hidden="true" />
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
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'full' ? (
              <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#2E2D29]" aria-hidden="true" />
            )}
            {copiedKey === 'full' ? 'Copied Full Package' : 'Copy Full Package'}
          </button>

          <button
            type="button"
            onClick={() =>
              setPreviewTab((prev) => (prev === 'none' ? 'full' : 'none'))
            }
            className="ml-auto inline-flex items-center gap-1.5 py-1.5 text-xs font-medium text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#45433E] hover:decoration-[#B9B4A9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="px-4 py-3 bg-[#1F1A12] border border-[#3E321F] rounded-md flex flex-wrap items-start justify-between gap-3 text-xs text-[#E6C792]"
        >
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-[#DFB575] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#F2D5A5]">
                Provenance Lock Preserved — "{lockedNotice.fieldLabel}" was not overwritten
              </p>
              <p className="mt-1 leading-relaxed">
                Attempted client reply{' '}
                <span className="font-mono text-[#EAE7E0]">"{lockedNotice.attemptedReply}"</span>{' '}
                was blocked because this field is locked as{' '}
                <span className="font-mono text-[#B5B9D6]">USER_EDITED</span>. Unlock the field or edit manually to adopt it.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissLockedNotice}
            className="text-[#DFB575] hover:text-[#EAE7E0] font-medium underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Collapsible Markdown Export Preview */}
      {previewTab !== 'none' && (
        <div className="border border-[#2A2A32] rounded-md bg-[#0C0C0F] text-[#EAE7E0] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-2.5 bg-[#141418] border-b border-[#26262C]">
            <div className="flex items-center gap-5">
              {(['full', 'brief', 'checklist', 'questions'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPreviewTab(t)}
                  className={`pb-2.5 -mb-px text-xs font-medium capitalize border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewTab === t
                      ? 'border-[#B9B4A9] text-[#EAE7E0]'
                      : 'border-transparent text-[#8F8C85] hover:text-[#EAE7E0]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[#7D7A74] pb-2">
              Plain-text Markdown output
            </span>
          </div>
          <pre className="p-4 text-xs font-mono text-[#D6D2C9] overflow-x-auto max-h-64 whitespace-pre-wrap break-words leading-relaxed">
            {previewContent}
          </pre>
        </div>
      )}

      {/* Specification Ledger */}
      <dl className="divide-y divide-[#202026] border-b border-[#26262C]">
        {FIELD_ORDER.map((key) => {
          const field = fields[key];
          const isEditing = editingKey === key;
          const prov = getProvenanceTone(field.provenance);
          const isUnresolved = field.value === field.defaultPlaceholder;

          return (
            <div
              key={field.key}
              className="py-4 px-3.5 -mx-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-start hover:bg-[#18181D] transition-colors rounded-md"
            >
              {/* Field Label, Provenance, Coordinate Anchor */}
              <dt className="md:col-span-4 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold tracking-tight text-[#EAE7E0]">
                    {field.label}
                  </span>
                  {field.locked && (
                    <Lock
                      className="w-3 h-3 text-[#B5B9D6] shrink-0"
                      aria-label="Locked by manual user edit"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                  <span className={`font-mono font-medium tracking-tight ${prov.textClass}`}>
                    {prov.label}
                  </span>
                  {field.sourceSpan && (
                    <>
                      <span className="text-[#3A3A44]" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => onJumpToFieldSpan(field)}
                        className="inline-flex items-center gap-0.5 font-mono text-[#B9B4A9] hover:text-[#EAE7E0] underline underline-offset-4 decoration-[#45433E] hover:decoration-[#B9B4A9] transition-colors cursor-pointer"
                        title="Highlight verbatim quote in manuscript viewer"
                      >
                        <ArrowUpLeft className="w-3 h-3" aria-hidden="true" />
                        [{field.sourceSpan[0]}, {field.sourceSpan[1]})
                      </button>
                    </>
                  )}
                </div>
              </dt>

              {/* Field Value or Inline Editor */}
              <dd className="md:col-span-8">
                {isEditing ? (
                  <div className="space-y-2.5">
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
                      className="w-full text-sm px-3 py-2 bg-[#0C0C0F] border border-[#B9B4A9] rounded text-[#EAE7E0] placeholder:text-[#66645F] focus:outline-none"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => commitEdit(field.key)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-[#0B0B0D] bg-[#B9B4A9] rounded hover:bg-[#CCC7BC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Save &amp; Lock Edit
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="text-xs font-medium text-[#8F8C85] hover:text-[#EAE7E0] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-[14px] leading-snug break-words ${
                          isUnresolved
                            ? 'text-[#75726C] italic font-normal'
                            : 'text-[#EAE7E0] font-medium'
                        }`}
                      >
                        {field.value}
                      </p>

                      {field.previousValue && field.provenance === 'CLIENT_REPLY' && (
                        <p className="text-[11.5px] text-[#B9B4A9]">
                          Updated from reply (previously: "{field.previousValue}")
                        </p>
                      )}

                      {field.conflictWarning && (
                        <p className="text-xs text-[#E08585] flex items-start gap-1.5 pt-0.5">
                          <AlertTriangle
                            className="w-3.5 h-3.5 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{field.conflictWarning}</span>
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pt-0.5">
                      <button
                        type="button"
                        onClick={() => startEditing(field)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#8F8C85] hover:text-[#EAE7E0] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        Edit
                      </button>
                      {field.locked && (
                        <button
                          type="button"
                          onClick={() => onUnlockField(field.key)}
                          title="Unlock manual edit and restore audited value"
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#B5B9D6] hover:text-[#EAE7E0] transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          Unlock
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      {/* Kickoff Deliverables & Readiness Checklist */}
      <div className="pt-2 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-editorial text-lg font-normal text-[#EAE7E0]">
            Kickoff Deliverables &amp; Readiness Checklist
          </h3>
          <span className="text-xs text-[#8F8C85] tabular-nums">
            {completedCount} of {scopeChecklist.length} core items verified
          </span>
        </div>

        <ul className="divide-y divide-[#202026] border-t border-b border-[#26262C]">
          {scopeChecklist.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-4 py-2.5 px-2.5 -mx-2.5 hover:bg-[#18181D] transition-colors rounded"
            >
              <label className="flex items-start gap-3 text-xs text-[#EAE7E0] cursor-pointer flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggleChecklistItem(item.id)}
                  className="mt-0.5 accent-[#B9B4A9] border-[#3A3A44] rounded cursor-pointer"
                />
                <span
                  className={
                    item.checked
                      ? 'text-[#EAE7E0] font-medium'
                      : 'text-[#A6A39C]'
                  }
                >
                  {item.label}
                </span>
              </label>

              <div className="flex items-center gap-2 text-[11px] shrink-0">
                <span
                  className={
                    item.status === 'READY'
                      ? 'text-[#84C49B] font-semibold'
                      : item.status === 'CONFLICT'
                      ? 'text-[#E08585] font-semibold'
                      : 'text-[#DFB575] font-medium'
                  }
                >
                  {item.status === 'READY'
                    ? 'Ready'
                    : item.status === 'CONFLICT'
                    ? 'Conflict'
                    : 'Pending'}
                </span>
                <span className="text-[#3A3A44]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[#7D7A74]">{item.provenance}</span>
              </div>
            </li>
          ))}
        </ul>

        {excludedChecklist.length > 0 && (
          <div className="pt-2 space-y-2">
            <h4 className="text-xs font-semibold text-[#A6A39C]">
              Confirmed Out-of-Scope Guardrails
            </h4>
            <ul className="divide-y divide-[#202026] border-t border-b border-[#26262C]">
              {excludedChecklist.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-3 py-2 text-xs text-[#A6A39C]"
                >
                  <span>{ex.label}</span>
                  <span className="font-mono text-[11px] text-[#7D7A74] shrink-0">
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
