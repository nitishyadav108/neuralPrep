// Order describes time complexity for the same input size and variable.
export const complexities = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)', 'O(n³)', 'O(2ⁿ)', 'O(n!)']
export const emptyMetrics = { minutes: null, confidence: null, complexity: '', mistake: '' }

// Keep within the study_entry ID limit even for a 96-character result ID.
export const currentAttemptId = problemId => 'try-' + problemId.slice(4)
export const solutionId = attemptId => 'solution-' + attemptId.slice('attempt-'.length)
