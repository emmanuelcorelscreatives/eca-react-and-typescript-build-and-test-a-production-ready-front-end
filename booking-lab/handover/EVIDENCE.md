# Record actual observations here

Use a separate copy of this record for each revision. Record the date, revision,
Node/npm/browser, exact command, working directory, exit code and sanitized
output location. No completed independent review or production observations
are prefilled.

1. In `/server-state.html` choose Editor and open BK-2048. Note version 7 and
   pending. Confirm it, check version 8, reload without signing out, then verify
   the same version from the fresh read. Sign-out resets the synthetic session.
2. Repeat a negative case from the [HTTP lab](../SERVER-STATE.md); retain the
   actual status and read-back without copying cookies or full headers.
3. In `/forms.html` try an invalid guest count, then correct it and save.
   This is a **different in-memory fixture**: its form does not write to the
   server-state API. Do not describe these two pages as one persistent journey.
4. Record any untested route, environment or accessibility requirement as
   pending. Capture the reviewer’s independent observations separately from yours.
