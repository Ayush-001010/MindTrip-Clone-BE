import assert from "node:assert/strict";
import { test } from "node:test";
import type { CopilotSession, ModelInfo } from "@github/copilot-sdk";
import CopilotClientFactory from "../../../../Factory/CopilotClientFactory";
import { parseVideoMoments } from "../../../../Interface/DataInterface/IVideoAnalysis";
import VideoAnalysisAgent from "./VideoAnalysisAgent";

function response(start: number, end: number): string {
    return JSON.stringify({ segments: [{ start, end, description: "A view", storyRoles: ["highlight"] }] });
}

test("confirmation clips overlapping segments to the reviewed window", () => {
    const segments = parseVideoMoments(response(53, 64), 53.5, 63.5, true);
    assert.deepEqual(segments.map(({ start, end }) => [start, end]), [[53.5, 63.5]]);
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
    assert.equal(requests.length, 2);
    assert.match(requests[1].prompt, /Segment 4-8s/);
    assert.match(requests[1].prompt, /absolute timestamps between 53.5 and 63.5/);
    assert.equal(requests[1].attachments, undefined);
    assert.equal(disconnected, true);
});
