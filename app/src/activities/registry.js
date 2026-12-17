// Activity type → screen component. Rules for each type (shuffle, evaluate, read-aloud) are in
// logic.js; a new type needs both.
//
// A screen gets { activity, view, status, wrongResponses, onAnswer }.
// onAnswer(response) returns CORRECT, WRONG or PROGRESS (see logic.js).
import { TYPES, isSupported } from './logic';
import DragDrop from './types/DragDrop';
import Matching from './types/Matching';
import MultipleChoice from './types/MultipleChoice';
import Typing from './types/Typing';

const COMPONENTS = {
  multiple_choice: MultipleChoice,
  drag_drop: DragDrop,
  matching: Matching,
  typing: Typing,
};

/** { Component, ...rules } for an activity, or null if the app can't play it. */
export function getActivityType(activity) {
  // isSupported checks own keys only, so content can't pick e.g. "constructor" off a prototype.
  if (!isSupported(activity) || !Object.prototype.hasOwnProperty.call(COMPONENTS, activity.type))
    return null;
  return { Component: COMPONENTS[activity.type], ...TYPES[activity.type] };
}
