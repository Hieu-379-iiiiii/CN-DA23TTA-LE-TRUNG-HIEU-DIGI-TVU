# Backend tests

The tests use Node.js's built-in test runner, so no additional test dependencies are required.

From the `Project` directory, run:

```sh
node --test tests/*.test.js
```

- `backend-unit.test.js` tests backend utility functions without starting the server or connecting to the database.
- `backend-api.test.js` starts the Express app on a temporary local port and checks API authentication and not-found responses. It does not require a running database.
