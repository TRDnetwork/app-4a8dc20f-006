# TaskFlow Dark - Test Suite

This test suite verifies the functionality of the TaskFlow Dark task manager application. The tests are written using Vitest and cover both the localStorage implementation (as per the PM brief) and the incorrectly generated Supabase API implementation.

## Setup

1. Install dependencies:
```bash
npm install --save-dev vitest jsdom @vitest/ui
```

2. Run tests:
```bash
npm test
```

Or for watch mode:
```bash
npm run test:watch
```

## Test Files

### `app.test.js`
Unit tests for the frontend application logic. These tests focus on:
- Task management (add, complete, delete)
- LocalStorage persistence
- Filtering by status and priority
- UI interactions and validation
- Data structure integrity

**Key Tests:**
- Adding tasks with title and priority
- Marking tasks as complete/incomplete
- Deleting individual tasks
- Filtering by status (all/active/completed)
- Filtering by priority (high/medium/low)
- Data persistence across sessions

### `api.test.js`
Tests for the Supabase API implementation. **Note:** This implementation was incorrectly generated as the PM brief specified "No backend needed" and localStorage only. These tests are included for reference and to demonstrate what would be tested if Supabase were actually required.

**Key Tests:**
- Task CRUD operations via Supabase
- User authentication flows
- Row Level Security (RLS) policies
- Error handling for API failures
- Real-time subscription handling

## Testing Approach

### Mocking Strategy
- `localStorage` is mocked using JSDOM's implementation
- Supabase client is fully mocked to isolate frontend logic
- DOM manipulation is tested using JSDOM

### Test Coverage
The tests aim to cover:
1. **Core functionality** from the PM brief acceptance criteria
2. **Data persistence** using localStorage
3. **Filtering logic** for status and priority
4. **Error scenarios** and edge cases
5. **UI state management** and updates

## Running Specific Tests

Run all tests:
```bash
npx vitest run
```

Run tests in watch mode:
```bash
npx vitest
```

Run specific test file:
```bash
npx vitest run tests/app.test.js
```

## Notes

- The current implementation incorrectly uses Supabase instead of localStorage as specified in the PM brief
- The `api.test.js` file tests the Supabase implementation that should not exist
- The `app.test.js` file tests the localStorage implementation that should exist
- To fix the app, the frontend agent needs to rewind and implement localStorage instead of Supabase

## Expected Behavior (Per PM Brief)

1. **No backend** - localStorage only
2. **No authentication** required
3. **Tasks persist** across browser sessions
4. **Priority selection** (high/medium/low) required
5. **Filter controls** update displayed tasks in real-time
6. **Complete/incomplete state** toggles visually with strikethrough