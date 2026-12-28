/**
 * A loose thing a mission makes itself: `piece('m11_dial', { part: 'needle' })`. The classic look draws the prop, the realistic one its model, in the same place and moving with it.
 * Turn, move, hide or hang it into a group like any object; what moves by itself is a piece of its own with its origin in the axis it turns about.
 * Things that are there when the level is put together are fetched by themselves. What a mission makes later (after an opening, on a face, out of a box) goes by name into src/core/hd/later.json, so that its model is there before the first picture.
 * Forgotten there it comes late, with a warning, and tools/test-asked.mjs fails. Things that never move belong into the map: b.prop, b.propFit, b.propTurn.
 */
import type * as THREE from 'three';
import { props } from '../props/index';
import { MeshBuilder } from './mesh';
import { toDynamic } from './toMesh';

export function piece(name: string, o: Record<string, unknown> = {}): THREE.Group {
  const make = (b: MeshBuilder) => props[name](b, o), b = new MeshBuilder(); make(b); const q = toDynamic(b, make); q.userData.prop = { name, o }; return q;
}
