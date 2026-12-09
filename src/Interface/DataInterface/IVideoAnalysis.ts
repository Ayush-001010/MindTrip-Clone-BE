import { z } from "zod";
import { momentScoreSchema, momentTagsSchema } from "./IPhotoAnalysis";

export const videoMomentsSchema = z.object({
    segments: z.array(z.object({
        start: z.number().finite().nonnegative(),
        end: z.number().finite().positive(),
        description: z.string().trim().min(1),
        storyRoles: z.array(z.enum(["opening", "journey", "highlight", "detail", "ending"])).min(1),
        momentTags: momentTagsSchema,
        scoreBreakdown: z.object({
            moment: momentScoreSchema,
            composition: z.number().int().min(0).max(2),
            technical: z.number().int().min(0).max(1),
            emotionalImpact: z.number().int().min(0).max(2),
            storyFit: z.number().int().min(0).max(1),
        }).strict(),
    }).strict()).max(5),
}).strict();

export type VideoMoment = z.infer<typeof videoMomentsSchema>["segments"][number] & { reelScore: number };

export function videoReelScore(score: unknown): number {
    if (score === undefined) return 6;
    return z.number().int().min(0).max(10).parse(score);
}

export interface IVideoFrame {
    path: string;
    timestamp: number;
}

export interface IVideoMetadata {
    duration: number;
    width: number;
    height: number;
    rotation: number;
    hasAudio: boolean;
}

export function parseVideoMoments(
    content: string,
    start: number,
    end: number,
    clipConfirmationToWindow = false,
): VideoMoment[] {
    const result = videoMomentsSchema.parse(JSON.parse(content));
    return result.segments.map(rawSegment => {
        const { moment, composition, technical, emotionalImpact, storyFit } = rawSegment.scoreBreakdown;
        const segment = {
            ...rawSegment,
            reelScore: moment + composition + technical + emotionalImpact + storyFit,
        };
        if (segment.start >= segment.end || segment.end - segment.start > 12) {
            throw new Error(`Segment ${segment.start}-${segment.end}s must have positive duration and last at most 12 seconds`);
        }
        if (segment.start < start || segment.end > end) {
            if (clipConfirmationToWindow && segment.start < end && segment.end > start) {
                const clipped = { ...segment, start: Math.max(segment.start, start), end: Math.min(segment.end, end) };
                console.warn("[Video analysis] Clipped confirmation segment to reviewed window:", {
                    original: [segment.start, segment.end], clipped: [clipped.start, clipped.end],
                });
                return clipped;
            }
            throw new Error(`Segment ${segment.start}-${segment.end}s must fit within ${start}-${end}s`);
        }
        return segment;
    });
}