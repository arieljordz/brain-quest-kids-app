// Activity type → screen component. Rules for each type (shuffle, check, read-aloud) are in
// logic.js. Phase 2.2 adds drag_drop, matching and typing here and in logic.js.
//
// A component gets: { activity, view, status, wrongResponses, onAnswer(response) }.
import { TYPES, isSupportedType } from './logic';
import MultipleChoice from './types/MultipleChoice';

const COMPONENTS = {
  multiple_choice: MultipleChoice,
};

/** { Component, ...rules } for a type, or null if the app can't play it yet. */
export function getActivityType(type) {
  // Own keys only, so content can't pick e.g. "constructor" off the object prototype.
  if (!isSupportedType(type) || !Object.prototype.hasOwnProperty.call(COMPONENTS, type))
    return null;
  return { Component: COMPONENTS[type], ...TYPES[type] };
}
