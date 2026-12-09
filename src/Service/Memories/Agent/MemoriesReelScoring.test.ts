import assert from "node:assert/strict";
import { test } from "node:test";
import type { CopilotSession } from "@github/copilot-sdk";
import models from "../../../DB/model";
import CopilotClientFactory from "../../../Factory/CopilotClientFactory";
import { IReelDirectorInput } from "../../../Interface/DataInterface/IReelDirection";
import * as previews from "../../ReelPlan/ReelVisualPreviews";
import MemoriesAgent from "./MemoriesAgent";

test("reel director receives photo, video and legacy scoring information", async t => {
    const makeMedia = (id: number, type: "pic" | "video", analysis: object) =>
        models.MemoriesPicAndAudio.build({
            id, memoryId: 1, type, tag: "Goa", url: `https://example.com/${id}`,
            isProcessed: true, analysisResult: JSON.stringify(analysis),
        });
    const media = [
        makeMedia(1, "pic", { ai: {
            reelScore: 7, momentScore: 4, momentTags: ["group-happy"],
            description: "People smiling", storyRoles: ["highlight"],
        } }),
        makeMedia(2, "video", { segments: [{
            start: 0, end: 3, reelScore: 9, scoreBreakdown: { moment: 4 },
            momentTags: ["scenic-moment"], description: "A view", storyRoles: ["ending"],
        }, {
            start: 4, end: 6, reelScore: 8, scoreBreakdown: { moment: 3 },
            momentTags: ["exploring"], description: "A trail", storyRoles: ["journey"],
        }] }),
        makeMedia(3, "video", { segments: [{
            start: 0, end: 2, description: "A road", storyRoles: ["journey"],
        }] }),
    ];
    t.mock.method(models.MemoriesPicAndAudio, "findAll", async () => media);
    t.mock.method(previews, "reelVisualPreviews", async function* () {});

    type Request = Parameters<CopilotSession["sendAndWait"]>[0];
    let input: IReelDirectorInput | undefined;
    t.mock.method(CopilotClientFactory.getInstance(), "createSession", async () => ({
        sendAndWait: async (request: Request) => {
            input = JSON.parse(request.prompt);
            return { data: { content: JSON.stringify({
                title: "Trip", musicWindowId: "window-1",
                scenes: [{ clipId: "p1", beats: 2, reason: "People smiling" }],
            }) } };
        },
        disconnect: async () => {},
    }));

    const result = await new MemoriesAgent().createReelPipeLine({
        memoryId: 1, template: "Journey", soundtrack: "", mood: "Happy",
        pace: "Fast", place: ["Goa"], targetSeconds: { min: 1, max: 4 },
    });

    assert.equal(result.success, true);
    assert.ok(input);
    assert.deepEqual(input.clips.map(({ id, mediaId }) => ({ id, mediaId })), [
        { id: "p1", mediaId: 1 }, { id: "v2-0", mediaId: 2 },
        { id: "v2-1", mediaId: 2 }, { id: "v3-0", mediaId: 3 },
    ]);
    assert.deepEqual(input.clips.map(({ id, score, scoreSource, momentScore, momentTags }) =>
        ({ id, score, scoreSource, momentScore, momentTags })), [
        { id: "p1", score: 7, scoreSource: "photo-ai", momentScore: 4, momentTags: ["group-happy"] },
        { id: "v2-0", score: 9, scoreSource: "video-breakdown", momentScore: 4, momentTags: ["scenic-moment"] },
        { id: "v2-1", score: 8, scoreSource: "video-breakdown", momentScore: 3, momentTags: ["exploring"] },
        { id: "v3-0", score: 6, scoreSource: "legacy-default", momentScore: undefined, momentTags: undefined },
    ]);
});
