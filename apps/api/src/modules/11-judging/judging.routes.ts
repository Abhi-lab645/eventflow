import { Router, type Request, type Response, type NextFunction } from "express";
import {
  CreateJudgingRubricSchema,
  UpdateJudgingRubricSchema,
  AssignJudgeSchema,
  UpdateJudgeAssignmentSchema,
  CreateSubmissionSchema,
  UpdateSubmissionSchema,
  DisqualifySubmissionSchema,
  SubmitScoreSchema,
  PublishResultsSchema,
} from "@eventflow/shared";
import { IdentityResolver, type SessionPrincipal } from "../../core/identity.resolver";
import { JudgingRubricService } from "./judging-rubric.service";
import { JudgeAssignmentService } from "./judge-assignment.service";
import { SubmissionService } from "./submission.service";
import { ScoringService } from "./scoring.service";
import { ResultsService } from "./results.service";
import { JudgingError } from "./judging.errors";
import { prisma } from "@eventflow/db";

export const judgingRouter: Router = Router();

// ============================================================================
// COMPETITION OVERVIEW & STANDALONE PORTAL ROUTES
// ============================================================================

/**
 * GET /api/events/:eventId/competition/overview
 */
judgingRouter.get(
  "/events/:eventId/competition/overview",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const overview = await ResultsService.getCompetitionOverview(principal, eventId);
      res.status(200).json({ status: "ok", overview });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/my-submissions
 */
judgingRouter.get(
  "/my-submissions",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const submissions = await SubmissionService.listMySubmissions(principal);
      res.status(200).json({ status: "ok", submissions });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/my-judging
 * Lists events and assignments for the logged-in judge.
 */
judgingRouter.get(
  "/my-judging",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const assignments = await prisma.judgeAssignment.findMany({
        where: {
          judgeMembershipId: principal.membershipId,
          universityId: principal.universityId,
          status: "ACTIVE",
        },
        include: {
          event: { select: { id: true, title: true, slug: true, startTime: true, endTime: true } },
          rubric: { select: { id: true, name: true, maxScore: true } },
          scores: { where: { isFinalized: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      const eventsWithProgress = await Promise.all(
        assignments.map(async (a) => {
          const totalSubmissions = await prisma.submission.count({
            where: {
              eventId: a.eventId,
              universityId: principal.universityId,
              status: { in: ["SUBMITTED", "SCORED", "UNDER_REVIEW"] },
            },
          });
          const completedCount = a.scores.length;
          return {
            assignmentId: a.id,
            eventId: a.eventId,
            eventTitle: a.event.title,
            eventSlug: a.event.slug,
            rubricName: a.rubric?.name ?? "General Rubric",
            maxScore: a.rubric?.maxScore ?? 100,
            assignedSubmissionsCount: totalSubmissions,
            completedEvaluationsCount: completedCount,
            pendingEvaluationsCount: Math.max(0, totalSubmissions - completedCount),
          };
        })
      );

      res.status(200).json({ status: "ok", assignments: eventsWithProgress });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// RUBRIC BUILDER & CRITERIA
// ============================================================================

/**
 * POST /api/events/:eventId/judging/rubrics
 */
judgingRouter.post(
  "/events/:eventId/judging/rubrics",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const parsed = CreateJudgingRubricSchema.parse(req.body);
      const rubric = await JudgingRubricService.createRubric(principal, eventId, parsed);
      res.status(201).json({ status: "ok", rubric });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/judging/rubrics
 */
judgingRouter.get(
  "/events/:eventId/judging/rubrics",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const rubrics = await JudgingRubricService.listRubrics(principal, eventId);
      res.status(200).json({ status: "ok", rubrics });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/judging/rubrics/:rubricId
 */
judgingRouter.get(
  "/events/:eventId/judging/rubrics/:rubricId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const rubricId = String(req.params.rubricId);
      const rubric = await JudgingRubricService.getRubric(principal, eventId, rubricId);
      res.status(200).json({ status: "ok", rubric });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/events/:eventId/judging/rubrics/:rubricId
 */
judgingRouter.put(
  "/events/:eventId/judging/rubrics/:rubricId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const rubricId = String(req.params.rubricId);
      const parsed = UpdateJudgingRubricSchema.parse(req.body);
      const rubric = await JudgingRubricService.updateRubric(principal, eventId, rubricId, parsed);
      res.status(200).json({ status: "ok", rubric });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/events/:eventId/judging/rubrics/:rubricId
 */
judgingRouter.delete(
  "/events/:eventId/judging/rubrics/:rubricId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const rubricId = String(req.params.rubricId);
      await JudgingRubricService.deleteRubric(principal, eventId, rubricId);
      res.status(200).json({ status: "ok", message: "Rubric deleted successfully." });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// JUDGE ASSIGNMENTS & ROSTER
// ============================================================================

/**
 * POST /api/events/:eventId/judging/judges
 */
judgingRouter.post(
  "/events/:eventId/judging/judges",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const parsed = AssignJudgeSchema.parse(req.body);
      const assignment = await JudgeAssignmentService.assignJudge(principal, eventId, parsed);
      res.status(201).json({ status: "ok", assignment });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/judging/judges
 */
judgingRouter.get(
  "/events/:eventId/judging/judges",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const judges = await JudgeAssignmentService.listJudges(principal, eventId);
      res.status(200).json({ status: "ok", judges });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/events/:eventId/judging/judges/:assignmentId
 */
judgingRouter.put(
  "/events/:eventId/judging/judges/:assignmentId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const assignmentId = String(req.params.assignmentId);
      const parsed = UpdateJudgeAssignmentSchema.parse(req.body);
      const assignment = await JudgeAssignmentService.updateJudgeAssignment(principal, eventId, assignmentId, parsed);
      res.status(200).json({ status: "ok", assignment });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/events/:eventId/judging/judges/:assignmentId
 */
judgingRouter.delete(
  "/events/:eventId/judging/judges/:assignmentId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const assignmentId = String(req.params.assignmentId);
      await JudgeAssignmentService.removeJudge(principal, eventId, assignmentId);
      res.status(200).json({ status: "ok", message: "Judge unassigned successfully." });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// SUBMISSIONS
// ============================================================================

/**
 * POST /api/events/:eventId/submissions
 */
judgingRouter.post(
  "/events/:eventId/submissions",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const parsed = CreateSubmissionSchema.parse(req.body);
      const submission = await SubmissionService.createSubmission(principal, eventId, parsed);
      res.status(201).json({ status: "ok", submission });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/submissions
 */
judgingRouter.get(
  "/events/:eventId/submissions",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const status = req.query.status ? String(req.query.status) : undefined;
      const search = req.query.search ? String(req.query.search) : undefined;
      const submissions = await SubmissionService.listSubmissions(principal, eventId, { status, search });
      res.status(200).json({ status: "ok", submissions });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/submissions/:submissionId
 */
judgingRouter.get(
  "/events/:eventId/submissions/:submissionId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const submission = await SubmissionService.getSubmission(principal, eventId, submissionId);
      res.status(200).json({ status: "ok", submission });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/events/:eventId/submissions/:submissionId
 */
judgingRouter.put(
  "/events/:eventId/submissions/:submissionId",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const parsed = UpdateSubmissionSchema.parse(req.body);
      const submission = await SubmissionService.updateSubmission(principal, eventId, submissionId, parsed);
      res.status(200).json({ status: "ok", submission });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/events/:eventId/submissions/:submissionId/disqualify
 */
judgingRouter.post(
  "/events/:eventId/submissions/:submissionId/disqualify",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const parsed = DisqualifySubmissionSchema.parse(req.body);
      const submission = await SubmissionService.disqualifySubmission(principal, eventId, submissionId, parsed);
      res.status(200).json({ status: "ok", submission });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// SCORING & EVALUATION
// ============================================================================

/**
 * POST /api/events/:eventId/submissions/:submissionId/score
 */
judgingRouter.post(
  "/events/:eventId/submissions/:submissionId/score",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const parsed = SubmitScoreSchema.parse(req.body);
      const score = await ScoringService.submitScore(principal, eventId, submissionId, parsed);
      res.status(200).json({ status: "ok", score });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/submissions/:submissionId/score
 * Returns the current judge's score for this submission.
 */
judgingRouter.get(
  "/events/:eventId/submissions/:submissionId/score",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const score = await ScoringService.getScore(principal, eventId, submissionId);
      res.status(200).json({ status: "ok", score });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/submissions/:submissionId/scores
 * Organizer view of all scores for a submission.
 */
judgingRouter.get(
  "/events/:eventId/submissions/:submissionId/scores",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const submissionId = String(req.params.submissionId);
      const scores = await ScoringService.listScoresForSubmission(principal, eventId, submissionId);
      res.status(200).json({ status: "ok", scores });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/judging/my-evaluations
 */
judgingRouter.get(
  "/events/:eventId/judging/my-evaluations",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const evaluations = await ScoringService.listJudgeEvaluations(principal, eventId);
      res.status(200).json({ status: "ok", evaluations });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// RESULTS & PUBLICATION
// ============================================================================

/**
 * GET /api/events/:eventId/results
 */
judgingRouter.get(
  "/events/:eventId/results",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const results = await ResultsService.getResults(principal, eventId);
      res.status(200).json({ status: "ok", results });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/events/:eventId/results/preview
 * Organizer calculated preview with rankings before publishing.
 */
judgingRouter.get(
  "/events/:eventId/results/preview",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const preview = await ResultsService.calculateRankings(principal, eventId);
      res.status(200).json({ status: "ok", preview });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/events/:eventId/results/publish
 */
judgingRouter.post(
  "/events/:eventId/results/publish",
  IdentityResolver.authMiddleware(),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const principal = (req as any).principal as SessionPrincipal;
      const eventId = String(req.params.eventId);
      const parsed = PublishResultsSchema.parse(req.body);
      const summary = await ResultsService.publishResults(principal, eventId, parsed);
      res.status(200).json({ status: "ok", results: summary });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================================
// ERROR HANDLER
// ============================================================================

judgingRouter.use((err: any, _req: Request, res: Response, next: NextFunction): void => {
  if (err instanceof JudgingError) {
    res.status(err.status).json({
      error: err.name,
      message: err.message,
      code: err.code,
    });
    return;
  }
  next(err);
});
