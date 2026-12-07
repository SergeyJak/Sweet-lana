# Sweet-lana: local WhatsApp pilot

This pilot does not modify the booking or admin pages or register endpoints, jobs, or providers. It never uses the production SQLite database, real appointments, customer numbers, or Svetlana's WhatsApp Business number. Nothing is enabled at deploy time.

## Run the complete flow without sending anything

With Node 24, run `npm run whatsapp:test` from the checkout. The command creates a new SQLite database in a temporary directory, models a pending synthetic visit and confirms it, advances a test clock to 24 hours before the visit, and prints both messages. A repeated tick verifies no duplicate. The test database is removed at the end. Use `npm test -- tests/unit/whatsapp-test.test.ts` for additional cancellation, rescheduling, failure, and transport-guard cases.

## Verify the Meta API separately with one test message

1. In [Meta Cloud API setup](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started#step-3-send-and-receive-messages), choose the Meta-provisioned **test** sender under **From**, not the existing business number. The CLI intentionally accepts only a Meta test sender shown with a `+1 555` prefix.
2. Add and verify your own WhatsApp number under **To**. Do not use any customer's number. Supply the following in a local environment or secret manager, never in the repo, chat, logs, or production hosting:
   - `SWEET_WA_ALLOW_META_TEST=1`
   - `SWEET_WA_META_TEST_PHONE_ID`: ID of the test **From** number (not the business account ID).
   - `SWEET_WA_META_TEST_SENDER`: displayed test **From** number in compact E.164 format, e.g. `+15551512000`.
   - `SWEET_WA_META_TEST_TO`: one verified **To** number in compact E.164.
   - `SWEET_WA_META_TEST_TOKEN`: temporary Meta API Setup token.
   - Optional `SWEET_WA_META_TEST_API_VERSION`, default `v27.0`.
3. Run **once**: `npm run whatsapp:test -- --meta-test`. It checks the sender ID against Meta's displayed number, then sends one Meta `hello_world` template. Confirm that it arrived on the phone. An API acceptance is not a delivery receipt. Only retry manually after checking the phone.

The confirmation and reminder text are **simulated** in the isolated flow. Real sends beyond the one stock test message require an approved provider/sender, Meta-approved LV/RU/EN utility templates, distinct optional WhatsApp consent (with opt-out), and a separately reviewed production outbox/dispatcher with delivery status. Do not copy this demo to a live scheduler.
