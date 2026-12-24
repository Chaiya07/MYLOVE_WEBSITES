import assert from "node:assert/strict";
import test from "node:test";
import { content } from "../src/content.js";
import { getSceneEffectKind } from "../src/scene-effects.js";

test("story effects are selected by scene name and adjacent scenes differ", () => {
  const animatedScenes = content.sections
    .map((scene) => ({
      name: scene.heading,
      effect: getSceneEffectKind(scene.heading)
    }))
    .filter((scene) => scene.effect !== null);

  assert.deepEqual(
    animatedScenes.map((scene) => scene.name),
    [
      "คืนหิมะตก",
      "ดำลงทะเล",
      "คืนของเรา",
      "วันที่ยาก",
      "สิ่งที่ผมชอบในตัวมีโช",
      "แกลเลอรี",
      "ซานต้า",
      "เปิดกล่อง",
      "มีโช เป็นแฟนกับผมนะ"
    ]
  );

  for (let index = 1; index < animatedScenes.length; index += 1) {
    assert.notEqual(animatedScenes[index].effect, animatedScenes[index - 1].effect);
  }
  assert.equal(getSceneEffectKind("แกลเลอรี"), "photo-flow");
  assert.equal(getSceneEffectKind("Scene 7"), null);
});
