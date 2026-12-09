import assert from "node:assert/strict";
import { test } from "node:test";
import { photoAnalysisResponseSchema } from "./IPhotoAnalysis";

const photo = {
    mediaId: "123",
    description: "People smiling together",
    scene: "people",
    subjects: ["people"],
    people: "group",
    shotType: "wide",
    mood: "joyful",
    storyRoles: ["highlight"],
    focalPoint: { x: 0.5, y: 0.5 },
    momentTags: ["group-happy"],
    momentScore: 4,
    reelScore: 8,
    issues: ["blurry"],
    uncertainties: [],
};

test("photo analysis accepts and preserves moment tags and scores", () => {
    const result = photoAnalysisResponseSchema.parse({ photos: [photo] });
    assert.deepEqual(result.photos[0].momentTags, ["group-happy"]);
    assert.equal(result.photos[0].momentScore, 4);
    assert.equal(photoAnalysisResponseSchema.safeParse({
        photos: [{ ...photo, momentTags: [], momentScore: 0 }],
    }).success, true);
});

test("photo analysis rejects invalid or missing moment scores and tags", () => {
    for (const changes of [
        { momentScore: -1 }, { momentScore: 5 }, { momentScore: 2.5 },
        { momentScore: undefined }, { momentTags: ["not-a-moment"] },
        { momentTags: undefined },
    ]) {
        assert.equal(photoAnalysisResponseSchema.safeParse({
            photos: [{ ...photo, ...changes }],
        }).success, false);
    }
});
