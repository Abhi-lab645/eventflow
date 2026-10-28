"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  MessageSquare,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Eye,
  BarChart3,
  Share2,
  Lock,
  Globe,
  Users,
  Copy,
  RefreshCw,
  Clock,
  Sparkles,
} from "lucide-react";
import { EventWorkspaceHeader } from "@/components/events/EventWorkspaceHeader";
import { eventsClient, type EventDetailItem } from "@/lib/events/client";
import { postEventClient } from "@/lib/post-event/client";
import type {
  FeedbackFormDto,
  FeedbackQuestionDto,
  FeedbackQuestionType,
} from "@eventflow/shared";
import { useAuth } from "@/contexts/AuthContext";

export default function EventFeedbackBuilderPage() {
  const params = useParams();
  const eventId = String(params.eventId);
  const { principal } = useAuth();

  const [event, setEvent] = useState<EventDetailItem | null>(null);
  const [form, setForm] = useState<FeedbackFormDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form Settings state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // New Question Modal State
  const [showAddQuestionModal, setShowAddQuestionModal] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newQuestionType, setNewQuestionType] = useState<FeedbackQuestionType>("RATING");
  const [newQuestionRequired, setNewQuestionRequired] = useState(true);
  const [newQuestionOptions, setNewQuestionOptions] = useState<string[]>(["Option 1", "Option 2"]);
  const [addingQuestion, setAddingQuestion] = useState(false);

  // Status transitions
  const [publishing, setPublishing] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isOrganizer =
    principal?.roles?.includes("ORGANIZER") ||
    principal?.roles?.includes("ADMIN") ||
    principal?.roles?.includes("UNIVERSITY_ADMIN") ||
    principal?.permissions?.includes("event.update");

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [ev, feedbackForm] = await Promise.all([
        eventsClient.getEvent(eventId),
        postEventClient.getEventFeedbackForm(eventId),
      ]);
      setEvent(ev);
      setForm(feedbackForm);
      if (feedbackForm) {
        setTitle(feedbackForm.title);
        setDescription(feedbackForm.description || "");
        setIsAnonymous(feedbackForm.isAnonymous);
        setAllowMultiple(feedbackForm.allowMultiple);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load feedback settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId]);

  const handleInitializeDefaultForm = async () => {
    try {
      setLoading(true);
      setError(null);
      const created = await postEventClient.createFeedbackForm(eventId, {
        title: `${event?.title || "Event"} Feedback Survey`,
        description: "Your honest feedback helps us improve future campus events and workshops.",
        isAnonymous: false,
        allowMultiple: false,
        questions: [
          {
            questionText: "How would you rate your overall experience?",
            questionType: "RATING",
            isRequired: true,
            sequenceOrder: 1,
          },
          {
            questionText: "How likely are you to recommend similar events to peers? (0-10)",
            questionType: "NPS",
            isRequired: true,
            sequenceOrder: 2,
          },
          {
            questionText: "What was the most valuable part of this event?",
            questionType: "MULTIPLE_CHOICE",
            isRequired: false,
            sequenceOrder: 3,
            options: [
              { label: "Keynote & Presentations", value: "presentations" },
              { label: "Hands-on Workshop", value: "workshop" },
              { label: "Networking & Mentorship", value: "networking" },
              { label: "Organization & Logistics", value: "logistics" },
            ],
          },
          {
            questionText: "What can we do to make the next edition even better?",
            questionType: "TEXT",
            isRequired: false,
            sequenceOrder: 4,
          },
        ],
      });
      setForm(created);
      setTitle(created.title);
      setDescription(created.description || "");
      setSuccessMessage("Feedback survey initialized with standard university questions!");
    } catch (err: any) {
      setError(err.message || "Failed to create feedback form");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!form) return;
    try {
      setSavingSettings(true);
      setError(null);
      const updated = await postEventClient.updateFeedbackForm(eventId, form.id, {
        title: title.trim(),
        description: description.trim() || undefined,
        isAnonymous,
        allowMultiple,
      });
      setForm(updated);
      setSuccessMessage("Survey settings updated successfully.");
    } catch (err: any) {
      setError(err.message || "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!form) return;
    try {
      setPublishing(true);
      if (form.isPublished && form.isActive) {
        const closed = await postEventClient.closeFeedbackForm(eventId, form.id);
        setForm(closed);
        setSuccessMessage("Survey is now closed to new responses.");
      } else {
        const published = await postEventClient.publishFeedbackForm(eventId, form.id);
        setForm(published);
        setSuccessMessage("Survey is now live and published for participants!");
      }
    } catch (err: any) {
      setError(err.message || "Failed to update publication status");
    } finally {
      setPublishing(false);
    }
  };

  const handleAddQuestion = async () => {
    if (!form) return;
    if (!newQuestionText.trim()) {
      alert("Please enter a question prompt.");
      return;
    }

    try {
      setAddingQuestion(true);
      let options = undefined;
      if (newQuestionType === "MULTIPLE_CHOICE") {
        options = newQuestionOptions
          .filter((opt) => opt.trim().length > 0)
          .map((opt) => ({ label: opt.trim(), value: opt.trim().toLowerCase().replace(/\s+/g, "_") }));
      }

      await postEventClient.addFeedbackQuestion(eventId, form.id, {
        questionText: newQuestionText.trim(),
        questionType: newQuestionType,
        isRequired: newQuestionRequired,
        sequenceOrder: form.questions.length + 1,
        options,
      });

      setShowAddQuestionModal(false);
      setNewQuestionText("");
      setNewQuestionOptions(["Option 1", "Option 2"]);
      setSuccessMessage("Question added to survey.");
      await loadData();
    } catch (err: any) {
      alert(err.message || "Failed to add question");
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!form) return;
    if (!confirm("Are you sure you want to delete this question?")) return;

    try {
      await postEventClient.deleteFeedbackQuestion(eventId, form.id, questionId);
      setSuccessMessage("Question deleted.");
      await loadData();
    } catch (err: any) {
      alert(err.message || "Cannot delete question");
    }
  };

  const handleCopySurveyLink = () => {
    const url = `${window.location.origin}/events/${eventId}/feedback/respond`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (loading && !event) {
    return (
      <div className="min-h-screen bg-[#F6F8F9] p-6 flex items-center justify-center">
        <div className="flex items-center gap-3 text-[#627080]">
          <RefreshCw className="w-5 h-5 animate-spin text-[#176B63]" />
          <span>Loading Survey Builder...</span>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-[#F6F8F9] p-6 text-center text-[#202A35]">
        <p>Event not found.</p>
        <Link href="/events" className="text-[#176B63] underline mt-4 inline-block">
          Return to Events
        </Link>
      </div>
    );
  }

  const responsesCount = form?.responsesCount || 0;
  const hasResponses = responsesCount > 0;

  return (
    <div className="min-h-screen bg-[#F6F8F9] pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Event Workspace Header */}
        <EventWorkspaceHeader event={event} activeTab="feedback" canEdit={isOrganizer} />

        {/* Alerts */}
        {error && (
          <div className="bg-[#FEF2F2] border border-[#FCA5A5] rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <div className="flex-1 text-sm text-[#991B1B]">{error}</div>
            <button
              onClick={() => setError(null)}
              className="text-[#DC2626] hover:text-[#991B1B] text-sm font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {successMessage && (
          <div className="bg-[#DCEEE5] border border-[#B9E0CE] rounded-xl p-4 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#1B6E4A] shrink-0 mt-0.5" />
            <div className="flex-1 text-sm text-[#1B6E4A] font-medium">{successMessage}</div>
            <button
              onClick={() => setSuccessMessage(null)}
              className="text-[#1B6E4A] hover:text-[#12574F] text-sm font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Sub-navigation Pills */}
        <div className="bg-white border border-[#E2E7EB] rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Link
              href={`/events/${eventId}/feedback`}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#176B63] text-white shadow-sm flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Form Builder</span>
            </Link>

            <Link
              href={`/events/${eventId}/feedback/responses`}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E7EB] bg-white text-[#202A35] hover:bg-[#F6F8F9] shadow-sm flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#71357B]" />
              <span>Responses & Analytics</span>
              {responsesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#DCE4F8] text-[#4C52A3] text-[10px] font-bold">
                  {responsesCount}
                </span>
              )}
            </Link>

            <Link
              href={`/events/${eventId}/feedback/respond`}
              target="_blank"
              className="px-4 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E7EB] bg-white text-[#202A35] hover:bg-[#F6F8F9] shadow-sm flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#627080]" />
              <span>Participant Preview</span>
            </Link>
          </div>

          {form && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleCopySurveyLink}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E7EB] bg-white text-[#202A35] hover:bg-[#F6F8F9] flex items-center gap-1.5 shadow-sm"
              >
                {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6E4A]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? "Link Copied!" : "Copy Survey Link"}</span>
              </button>

              <button
                onClick={handleTogglePublish}
                disabled={publishing}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg text-white transition-all shadow-sm flex items-center gap-1.5 ${
                  form.isPublished && form.isActive
                    ? "bg-[#E05828] hover:bg-[#C8491C]"
                    : "bg-[#1B6E4A] hover:bg-[#12574F]"
                }`}
              >
                {publishing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : form.isPublished && form.isActive ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>
                  {form.isPublished && form.isActive ? "Close Survey" : "Publish Survey"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* STATE A: NO FORM INITIALIZED */}
        {!form ? (
          <div className="bg-white border border-[#E2E7EB] rounded-xl p-12 text-center shadow-sm max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 bg-[#DCEEE5] rounded-xl flex items-center justify-center mx-auto text-[#176B63]">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#202A35]">Initialize Event Feedback Survey</h3>
              <p className="text-xs text-[#627080] mt-1 max-w-md mx-auto leading-relaxed">
                Gather valuable participant feedback, calculate your official Net Promoter Score (NPS),
                and analyze attendee impressions with deterministic charts.
              </p>
            </div>
            {isOrganizer ? (
              <button
                onClick={handleInitializeDefaultForm}
                className="px-6 py-2.5 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] shadow-sm inline-flex items-center gap-2 transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Initialize Standard Survey</span>
              </button>
            ) : (
              <p className="text-xs text-[#627080]">Only event organizers can create a feedback survey.</p>
            )}
          </div>
        ) : (
          /* STATE B: FORM BUILDER & SETTINGS */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Questions List & Builder */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white border border-[#E2E7EB] rounded-xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-[#E2E7EB] pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#202A35]">Survey Questions ({form.questions.length})</h3>
                    <p className="text-xs text-[#627080]">
                      Participants complete these questions on the mobile-friendly response page.
                    </p>
                  </div>
                  {isOrganizer && !hasResponses && (
                    <button
                      onClick={() => setShowAddQuestionModal(true)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] shadow-sm inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Question</span>
                    </button>
                  )}
                </div>

                {hasResponses && (
                  <div className="p-3 bg-[#FEF5F0] border border-[#FCE5D4] rounded-lg text-xs text-[#9A680C] flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      Questions are locked and cannot be added or deleted because {responsesCount} response(s) have already been submitted.
                    </span>
                  </div>
                )}

                {/* Questions List */}
                <div className="space-y-3">
                  {form.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 border border-[#E2E7EB] rounded-lg bg-[#FCFDFD] hover:bg-white transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-[#E2E7EB] text-[#202A35] text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#202A35]">{q.questionText}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#E2E7EB] text-[#202A35]">
                                {q.questionType}
                              </span>
                              {q.isRequired ? (
                                <span className="text-[10px] text-[#DC2626] font-semibold">Required</span>
                              ) : (
                                <span className="text-[10px] text-[#627080]">Optional</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {isOrganizer && !hasResponses && (
                          <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="p-1.5 text-[#627080] hover:text-[#DC2626] rounded-md transition-colors"
                            title="Delete question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {q.options && q.options.length > 0 && (
                        <div className="pl-7 pt-1 flex flex-wrap gap-1.5">
                          {q.options.map((opt) => (
                            <span
                              key={opt.value}
                              className="px-2 py-0.5 rounded text-[10px] bg-white border border-[#E2E7EB] text-[#627080]"
                            >
                              {opt.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Col: Survey Settings */}
            <div className="space-y-4">
              <div className="bg-white border border-[#E2E7EB] rounded-xl p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-[#202A35] border-b border-[#E2E7EB] pb-3">
                  Survey Configuration
                </h3>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202A35] mb-1">
                      Survey Title
                    </label>
                    <input
                      type="text"
                      disabled={!isOrganizer}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full text-xs border border-[#E2E7EB] rounded-lg p-2.5 bg-white text-[#202A35] focus:outline-none focus:ring-1 focus:ring-[#176B63]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#202A35] mb-1">
                      Instructions / Description
                    </label>
                    <textarea
                      rows={3}
                      disabled={!isOrganizer}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full text-xs border border-[#E2E7EB] rounded-lg p-2.5 bg-white text-[#202A35] focus:outline-none focus:ring-1 focus:ring-[#176B63]"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#E2E7EB] space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isOrganizer || hasResponses}
                        checked={isAnonymous}
                        onChange={(e) => setIsAnonymous(e.target.checked)}
                        className="rounded text-[#176B63] focus:ring-[#176B63]"
                      />
                      <div>
                        <span className="text-xs font-semibold text-[#202A35]">Anonymous Responses</span>
                        <p className="text-[11px] text-[#627080]">
                          Redacts student names and IDs from organizer results
                        </p>
                      </div>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!isOrganizer}
                        checked={allowMultiple}
                        onChange={(e) => setAllowMultiple(e.target.checked)}
                        className="rounded text-[#176B63] focus:ring-[#176B63]"
                      />
                      <div>
                        <span className="text-xs font-semibold text-[#202A35]">Allow Multiple Submissions</span>
                        <p className="text-[11px] text-[#627080]">
                          Participants can submit more than once
                        </p>
                      </div>
                    </label>
                  </div>

                  {isOrganizer && (
                    <button
                      onClick={handleSaveSettings}
                      disabled={savingSettings || !title.trim()}
                      className="w-full mt-3 py-2 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] disabled:opacity-50 transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      {savingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                      <span>Save Survey Settings</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Status Summary Card */}
              <div className="bg-white border border-[#E2E7EB] rounded-xl p-4 shadow-sm space-y-2">
                <span className="text-[11px] font-bold text-[#627080] uppercase tracking-wider">
                  Live Status Summary
                </span>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#627080]">State</span>
                  {form.isPublished && form.isActive ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DCEEE5] text-[#1B6E4A]">
                      Active & Accepting Responses
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E2E7EB] text-[#627080]">
                      Closed / Unpublished
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#627080]">Responses Received</span>
                  <span className="font-semibold text-[#202A35]">{responsesCount}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ADD QUESTION MODAL */}
        {showAddQuestionModal && (
          <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl border border-[#E2E7EB] space-y-4">
              <h3 className="text-sm font-bold text-[#202A35]">Add Survey Question</h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#202A35] mb-1">
                    Question Text
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rate the speaker's clarity"
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    className="w-full text-xs border border-[#E2E7EB] rounded-lg p-2 bg-white text-[#202A35] focus:outline-none focus:ring-1 focus:ring-[#176B63]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202A35] mb-1">
                    Question Type
                  </label>
                  <select
                    value={newQuestionType}
                    onChange={(e) => setNewQuestionType(e.target.value as FeedbackQuestionType)}
                    className="w-full text-xs border border-[#E2E7EB] rounded-lg p-2 bg-white text-[#202A35]"
                  >
                    <option value="RATING">Rating (1 to 5 Stars)</option>
                    <option value="NPS">Net Promoter Score (0 to 10 Scale)</option>
                    <option value="MULTIPLE_CHOICE">Multiple Choice (Checkboxes)</option>
                    <option value="TEXT">Open Text Comment</option>
                  </select>
                </div>

                {newQuestionType === "MULTIPLE_CHOICE" && (
                  <div>
                    <label className="block text-xs font-semibold text-[#202A35] mb-1">
                      Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Keynotes, Workshops, Networking"
                      value={newQuestionOptions.join(", ")}
                      onChange={(e) => setNewQuestionOptions(e.target.value.split(","))}
                      className="w-full text-xs border border-[#E2E7EB] rounded-lg p-2 bg-white text-[#202A35]"
                    />
                  </div>
                )}

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={newQuestionRequired}
                    onChange={(e) => setNewQuestionRequired(e.target.checked)}
                    className="rounded text-[#176B63] focus:ring-[#176B63]"
                  />
                  <span className="text-xs text-[#202A35]">Answer is mandatory</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E7EB]">
                <button
                  onClick={() => setShowAddQuestionModal(false)}
                  disabled={addingQuestion}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E7EB] text-[#627080] hover:text-[#202A35]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddQuestion}
                  disabled={addingQuestion || !newQuestionText.trim()}
                  className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#176B63] text-white hover:bg-[#12574F] disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-sm"
                >
                  {addingQuestion ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>Add Question</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
