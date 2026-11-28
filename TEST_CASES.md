# Test Cases — Currency Converter (Phase 2)

## Overview
Manual functional, validation, and optimization test cases executed to verify the Go backend (`main.go`) and JavaScript frontend (`public/app.js`, `cmd/web/templates/index.html`) prior to Phase 2 submission.

---

### TC-01: Missing API Key on Startup (`main.go`)
* **Preconditions:** `.env` file is missing or `API_KEY` is unset in the environment.
* **Steps:** Run `go run .` from the project root directory.
* **Expected Result:** Server logs `API_KEY is not set in environment` and exits immediately (`log.Fatal`).
* **Why It Matters:** Failing fast at startup prevents the server from running in a broken state where every downstream ExchangeRate-API call would fail.
* **Status:** Pass

---

### TC-02: Backend Invalid Query Validation (`/convert`)
* **Preconditions:** Server is running on `:8080`.
* **Steps:** Open `http://localhost:8080/convert?amount=abc&from=USD&to=TWD` directly in a browser.
* **Expected Result:** Server responds with HTTP `400 Bad Request` and message `Amount must be a valid number`.
* **Why It Matters:** Backend validation (`strconv.ParseFloat`) protects the endpoint against malformed requests sent directly via URL or `curl`, bypassing frontend checks.
* **Status:** Pass

---

### TC-03: Client-Side Non-Positive Input Guard (`public/app.js`)
* **Preconditions:** Main converter is loaded on `http://localhost:8080`.
* **Steps:** Enter `0`, `-25`, or clear the `#amount` input field completely.
* **Expected Result:** No network request is sent to `/convert`; `#result` clears to empty text and nothing is added to history.
* **Why It Matters:** Catching empty, `NaN`, or non-positive values (`amount <= 0`) on the client prevents unnecessary backend calls and keeps conversion history clean.
* **Status:** Pass

---

### TC-04: Same-Currency Optimization (`public/app.js`)
* **Preconditions:** `#from` and `#to` dropdowns are both set to `USD`.
* **Steps:** Enter `50` into the `#amount` field.
* **Expected Result:** `#result` immediately displays `50 USD = 50.00 USD` without sending a network request to `/convert`.
* **Why It Matters:** Since converting a currency to itself is always 1:1, short-circuiting on the client eliminates round-trip latency and preserves external API quota.
* **Status:** Pass

---

### TC-05: Currency Swap Button (`#swap` in `public/app.js`)
* **Preconditions:** `#amount` is set to `100`, `#from` is `USD`, and `#to` is `TWD`.
* **Steps:** Click the `#swap` button between the two currency dropdowns.
* **Expected Result:** `#from` updates to `TWD`, `#to` updates to `USD`, and a recalculated conversion triggers automatically.
* **Why It Matters:** Verifies two-way value swapping in the DOM and automatic recalculation via `scheduleConvert()` without requiring the user to re-enter the amount.
* **Status:** Pass