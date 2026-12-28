// Form validation helpers. Each function returns an object of
// { fieldName: 'error message' }. An empty object means the form is valid.
import { FREQUENCY_LABELS, GOAL_CATEGORIES, STATUS_LABELS } from './constants'
import { DATE_KEY_PATTERN } from './dates'
import { GROUP_CODE_PATTERN } from './groupCode'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const MIN_PASSWORD_LENGTH = 8
export const MAX_NAME_LENGTH = 50
export const MAX_GOAL_TITLE_LENGTH = 100
export const MAX_GOAL_DESCRIPTION_LENGTH = 500
export const MAX_GROUP_NAME_LENGTH = 60
export const MAX_NOTE_LENGTH = 140
export const MAX_STAKE_LENGTH = 60
export const MAX_REWARD_NAME_LENGTH = 60
export const MAX_REWARD_COST = 1000000

export function validateSignUp({ name, email, password, confirmPassword }) {
  const errors = {}

  if (!name.trim()) {
    errors.name = 'Name is required.'
  } else if (name.trim().length > MAX_NAME_LENGTH) {
    errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`
  }

  if (!email.trim()) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function validateSignIn({ email, password }) {
  const errors = {}

  if (!email.trim()) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  }

  return errors
}

// Shared by personal and group goals. Adds to `errors`.
function validateDates(errors, startDate, endDate) {
  if (!DATE_KEY_PATTERN.test(startDate)) {
    errors.startDate = 'Start date is required.'
  }

  // End date is optional. 'YYYY-MM-DD' strings compare in date order.
  if (endDate) {
    if (!DATE_KEY_PATTERN.test(endDate)) {
      errors.endDate = 'Enter a valid date.'
    } else if (!errors.startDate && endDate < startDate) {
      errors.endDate = 'End date must be on or after the start date.'
    }
  }
}

export function validateGoal({ title, description, category, frequency, timesPerWeek, startDate, endDate, status }) {
  const errors = {}

  if (!title.trim()) {
    errors.title = 'Goal title is required.'
  } else if (title.trim().length > MAX_GOAL_TITLE_LENGTH) {
    errors.title = `Goal title must be ${MAX_GOAL_TITLE_LENGTH} characters or fewer.`
  }

  if (description.trim().length > MAX_GOAL_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_GOAL_DESCRIPTION_LENGTH} characters or fewer.`
  }

  if (!GOAL_CATEGORIES.includes(category)) {
    errors.category = 'Choose a category.'
  }

  if (!Object.hasOwn(FREQUENCY_LABELS, frequency) && frequency !== 'once') {
    errors.frequency = 'Choose how often.'
  }

  const times = Number(timesPerWeek)
  if (frequency === 'weekly' && !(Number.isInteger(times) && times >= 1 && times <= 7)) {
    errors.timesPerWeek = 'Choose 1 to 7 days.'
  }

  validateDates(errors, startDate, endDate)

  if (!Object.hasOwn(STATUS_LABELS, status)) {
    errors.status = 'Choose a status.'
  }

  return errors
}

export function validateGroupName({ name }) {
  const errors = {}
  if (!name.trim()) {
    errors.name = 'Group name is required.'
  } else if (name.trim().length > MAX_GROUP_NAME_LENGTH) {
    errors.name = `Group name must be ${MAX_GROUP_NAME_LENGTH} characters or fewer.`
  }
  return errors
}

export function validateJoinCode({ code }) {
  const errors = {}
  if (!code) {
    errors.code = 'Enter the 6-character code.'
  } else if (!GROUP_CODE_PATTERN.test(code)) {
    errors.code = 'Codes are 6 letters and numbers, like K7MP2Q.'
  }
  return errors
}

// The start and end dates shared by all of a group's goals.
export function validateGroupDates({ startDate, endDate }) {
  const errors = {}
  validateDates(errors, startDate, endDate)
  return errors
}

export function validateGroupGoal({ title, description, frequency }) {
  const errors = {}
  if (!title.trim()) {
    errors.title = 'Goal title is required.'
  } else if (title.trim().length > MAX_GOAL_TITLE_LENGTH) {
    errors.title = `Goal title must be ${MAX_GOAL_TITLE_LENGTH} characters or fewer.`
  }
  if (description.trim().length > MAX_GOAL_DESCRIPTION_LENGTH) {
    errors.description = `Description must be ${MAX_GOAL_DESCRIPTION_LENGTH} characters or fewer.`
  }
  if (!Object.hasOwn(FREQUENCY_LABELS, frequency)) {
    errors.frequency = 'Choose how often.'
  }
  return errors
}

// Group reward and punishment: each up to 60 characters, and everyone must
// reach 1–100 percent of the week.
export function validateStakes({ reward, punishment, need }) {
  const errors = {}
  if (reward.trim().length > MAX_STAKE_LENGTH) {
    errors.reward = `Keep it to ${MAX_STAKE_LENGTH} characters or fewer.`
  }
  if (punishment.trim().length > MAX_STAKE_LENGTH) {
    errors.punishment = `Keep it to ${MAX_STAKE_LENGTH} characters or fewer.`
  }
  const percent = Number(need)
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) {
    errors.need = 'Enter a whole number from 1 to 100.'
  }
  return errors
}

// A big goal's end date and its four rewards. Returns a message, or ''.
export function validatePlanRewards({ endDate, rewards }, startKey) {
  if (endDate && endDate < startKey) return 'The end date can’t be before you made the goal.'
  if (rewards.some((text) => text.trim().length > MAX_STAKE_LENGTH)) {
    return `Keep each reward to ${MAX_STAKE_LENGTH} characters or fewer.`
  }
  return ''
}

export function validateReward({ name, cost }) {
  const errors = {}
  if (!name.trim()) {
    errors.name = 'Name your reward.'
  } else if (name.trim().length > MAX_REWARD_NAME_LENGTH) {
    errors.name = `Keep it to ${MAX_REWARD_NAME_LENGTH} characters or fewer.`
  }
  const price = Number(cost)
  if (!Number.isInteger(price) || price < 1 || price > MAX_REWARD_COST) {
    errors.cost = 'Enter the cost in whole rupees.'
  }
  return errors
}
