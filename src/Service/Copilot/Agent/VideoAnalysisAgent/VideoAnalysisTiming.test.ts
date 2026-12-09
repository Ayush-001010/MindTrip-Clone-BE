import assert from "node:assert/strict";
import { test } from "node:test";
import type { CopilotSession, ModelInfo } from "@github/copilot-sdk";
import CopilotClientFactory from "../../../../Factory/CopilotClientFactory";
import { parseVideoMoments, videoReelScore } from "../../../../Interface/DataInterface/IVideoAnalysis";
import VideoAnalysisAgent from "./VideoAnalysisAgent";

function response(start: number, end: number): string {
    return JSON.stringify({ segments: [{
        start, end, description: "A view", storyRoles: ["highlight"], momentTags: ["peaceful-scenery"],
        scoreBreakdown: { moment: 4, composition: 2, technical: 1, emotionalImpact: 2, storyFit: 1 },
    }] });
}

test("confirmation clips overlapping segments to the reviewed window", () => {
    const segments = parseVideoMoments(response(53, 64), 53.5, 63.5, true);
    assert.deepEqual(segments.map(({ start, end }) => [start, end]), [[53.5, 63.5]]);
    assert.equal(segments[0].reelScore, 10);
    assert.deepEqual(segments[0].momentTags, ["peaceful-scenery"]);
});

test("video scoring validates breakdowns and preserves old analyses", () => {
    const data = JSON.parse(response(1, 4));
    data.segments[0].scoreBreakdown = {
        moment: 0, composition: 0, technical: 0, emotionalImpact: 0, storyFit: 0,
    };
    assert.equal(parseVideoMoments(JSON.stringify(data), 0, 5)[0].reelScore, 0);
    data.segments[0].scoreBreakdown = {
        moment: 3, composition: 2, technical: 0, emotionalImpact: 1, storyFit: 1,
    };
    assert.equal(parseVideoMoments(JSON.stringify(data), 0, 5)[0].reelScore, 7);
    for (const [field, value] of [["moment", 5], ["composition", 3], ["technical", -1],
        ["emotionalImpact", 1.5], ["storyFit", 2]] as const) {
        const invalid = structuredClone(data);
        invalid.segments[0].scoreBreakdown[field] = value;
        assert.throws(() => parseVideoMoments(JSON.stringify(invalid), 0, 5));
    }
    data.segments[0].momentTags = ["unknown"];
    assert.throws(() => parseVideoMoments(JSON.stringify(data), 0, 5));
    assert.equal(videoReelScore(undefined), 6);
    assert.equal(videoReelScore(0), 0);
    assert.equal(videoReelScore(10), 10);
    assert.throws(() => videoReelScore(11));
    assert.throws(() => videoReelScore("8"));
});

test("invalid or unrelated segments are rejected instead of being clipped", () => {
    assert.throws(() => parseVideoMoments(response(4, 8), 53.5, 63.5, true), /Segment 4-8s must fit within 53.5-63.5s/);
    assert.throws(() => parseVideoMoments(response(53, 66), 53.5, 63.5, true), /last at most 12 seconds/);
    assert.throws(() => parseVideoMoments(response(60, 59), 53.5, 63.5, true), /positive duration/);
    assert.throws(() => parseVideoMoments(response(53, 64), 53.5, 63.5), /must fit within/);
});

test("agent retries unrelated timestamps with explicit absolute window bounds", async t => {
    const client = CopilotClientFactory.getInstance();
    const model: ModelInfo = {
        id: "vision-model", name: "vision-model",
        capabilities: {
            supports: { vision: true, reasoningEffort: false },
            limits: { max_context_window_tokens: 10000, vision: {
                max_prompt_images: 8, max_prompt_image_size: 1000000, supported_media_types: ["image/jpeg"],
            } },
        },
    };
    t.mock.method(client, "start", async () => {});
    t.mock.method(client, "listModels", async () => [model]);
    type Request = Parameters<CopilotSession["sendAndWait"]>[0];
    const requests: Request[] = [];
    let disconnected = false;
    t.mock.method(client, "createSession", async () => ({
        sendAndWait: async (request: Request) => {
            requests.push(request);
            return { data: { content: requests.length === 1 ? response(4, 8) : response(53, 64) } };
        },
        disconnect: async () => { disconnected = true; },
    }));

    const result = await new VideoAnalysisAgent().analyse({
        videoId: 74, tag: "Beach", pass: "confirmation", duration: 70, start: 53.5, end: 63.5,
        frames: [{ path: "/frame.jpg", timestamp: 55 }], transcript: [],
    });
    assert.deepEqual(result.map(({ start, end }) => [start, end]), [[53.5, 63.5]]);
    assert.equal(result[0].reelScore, 10);
    assert.equal(requests.length, 2);
    assert.match(requests[1].prompt, /Segment 4-8s/);
    assert.match(requests[1].prompt, /absolute timestamps between 53.5 and 63.5/);
    assert.equal(requests[1].attachments, undefined);
    assert.equal(disconnected, true);
});
