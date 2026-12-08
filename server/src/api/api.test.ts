import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Summary, Transaction } from '@webspend/shared';
import { loadConfig } from '../config.ts';
import { openDb } from '../db/index.ts';
import { MailboxAccessEnded, type MailboxSource } from '../intake/mailbox.ts';
import { pollAll } from '../intake/poller.ts';
import { fixedSource } from '../rates/fixed.ts';
import { storeRates } from '../rates/store.ts';
import { buildApp } from './app.ts';

async function client() {
  const db = await openDb({ dataDir: 'memory://' });
  await storeRates(db, '2026-01-01', { NGN: 1500, GBP: 0.78, EUR: 0.92 });
  const config = loadConfig({ NODE_ENV: 'test', RATE_SOURCE: 'fixed', FIXED_RATES: 'NGN:1500' });
  const app = buildApp({ db, config, rateSource: fixedSource({ NGN: 1500 }) });
  let cookie = '';
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await app.request(path, {
      method,
      headers: {
        'content-type': 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0]!;
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  const raw = (path: string) => app.request(path, { headers: cookie ? { cookie } : {} });
  return { db, call, raw };
}

test('sign in, categorise, enter a transaction, read the summary, remember the payee', async () => {
  const { db, call } = await client();

  assert.equal((await call('GET', '/api/me')).status, 401);
  const meta = await call('GET', '/api/meta');
  assert.deepEqual(meta.body, { version: '0.1.0', googleAuth: false, devAuth: true });

  const signIn = await call('POST', '/auth/dev', { email: 'dev@webspend.local' });
  assert.equal(signIn.status, 200);
  assert.ok(signIn.body.token);
  assert.equal(signIn.body.user.defaultCurrency, 'NGN');

  const me = await call('GET', '/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, 'dev@webspend.local');

  const categories = await call('GET', '/api/categories');
  assert.equal(categories.body.categories.length, 6);
  const created = await call('POST', '/api/categories', { name: 'Gifts' });
  assert.equal(created.status, 201);
  assert.equal((await call('POST', '/api/categories', { name: 'gifts' })).status, 409);
  assert.equal((await call('POST', '/api/categories', { name: '' })).status, 400);
  assert.equal(
    (await call('POST', '/api/categories', { name: '' })).body.error.code,
    'invalid_request',
  );

  const accounts = await call('GET', '/api/accounts');
  const cash = accounts.body.accounts.find((a: { bank: string }) => a.bank === 'cash');
  assert.equal(cash.status, 'off');

  const entry = await call('POST', '/api/transactions', {
    accountId: cash.id,
    occurredAt: '2026-10-03T12:00:00+01:00',
    type: 'expense',
    amountMinor: 150_000,
    currency: 'NGN',
    userDescription: 'Lunch',
    counterpartyName: 'Mama Put',
  });
  assert.equal(entry.status, 201);
  const transaction: Transaction = entry.body.transaction;
  assert.equal(transaction.title, 'Lunch');
  assert.equal(transaction.usdMinor, 100);
  assert.equal(transaction.defaultMinor, 150_000);
  assert.equal(transaction.source, 'manual');
  await call('POST', '/api/transactions', {
    accountId: cash.id,
    occurredAt: '2026-10-04T12:00:00+01:00',
    type: 'expense',
    amountMinor: 50_000,
    currency: 'NGN',
    userDescription: 'Dinner',
    counterpartyName: 'Mama Put',
  });
  await call('POST', '/api/transactions', {
    accountId: cash.id,
    occurredAt: '2026-10-04T13:00:00+01:00',
    type: 'income',
    amountMinor: 1_000_000,
    currency: 'NGN',
    userDescription: 'Sold a bike',
  });

  await call('PATCH', '/api/settings', { monthlyBudgetMinor: 1_000_000 });
  const summary = await call('GET', '/api/summary?month=2026-10');
  const s: Summary = summary.body;
  assert.equal(s.spentMinor, 200_000);
  assert.equal(s.incomeMinor, 1_000_000);
  assert.equal(s.leftMinor, 800_000);
  assert.equal(s.spentUsdMinor, 133);
  assert.equal(s.todayPerUsd, 1500);
  assert.equal(s.uncategorisedCount, 2);
  assert.deepEqual(s.byCategory, [
    { categoryId: null, name: 'Needs a category', minor: 200_000, usdMinor: 133, count: 2 },
  ]);

  const patched = await call('PATCH', `/api/transactions/${transaction.id}`, {
    categoryId: created.body.category.id,
    rememberForPayee: true,
  });
  assert.equal(patched.body.transaction.categoryName, 'Gifts');
  const list = await call('GET', '/api/transactions?month=2026-10&categoryId=none');
  assert.equal(list.body.transactions.length, 1);
  assert.equal(list.body.transactions[0].title, 'Sold a bike');
  assert.equal(list.body.hasMore, false);
  const search = await call('GET', '/api/transactions?q=dinner');
  assert.equal(search.body.transactions.length, 1);
  assert.equal(search.body.transactions[0].categoryName, 'Gifts');
  const [rule] = await db.query('select payee_key from payee_rules');
  assert.equal(rule!.payee_key, 'mama put');

  const before = patched.body.transaction;
  const edited = await call('PATCH', `/api/transactions/${transaction.id}`, {
    title: 'Dinner with Ada',
    amountMinor: before.amountMinor + 500,
    occurredAt: '2026-10-02T19:30:00+01:00',
    counterpartyName: 'Mama Put Kitchen',
  });
  assert.equal(edited.body.transaction.title, 'Dinner with Ada');
  assert.equal(edited.body.transaction.userTitle, 'Dinner with Ada');
  assert.equal(edited.body.transaction.amountMinor, before.amountMinor + 500);
  assert.equal(edited.body.transaction.occurredAt, '2026-10-02T18:30:00.000Z');
  assert.equal(edited.body.transaction.counterpartyName, 'Mama Put Kitchen');
  const restored = await call('PATCH', `/api/transactions/${transaction.id}`, {
    title: null,
    amountMinor: before.amountMinor,
    occurredAt: before.occurredAt,
    counterpartyName: before.counterpartyName,
  });
  assert.equal(restored.body.transaction.title, before.title);

  const usd = await call('PATCH', '/api/settings', { defaultCurrency: 'USD' });
  assert.equal(usd.body.user.defaultCurrency, 'USD');
  const converted = await call('GET', `/api/transactions/${transaction.id}`);
  assert.equal(converted.body.transaction.defaultCurrency, 'USD');
  assert.equal(converted.body.transaction.defaultMinor, 100);
  assert.equal(converted.body.transaction.usdMinor, 100);
  const usdSummary: Summary = (await call('GET', '/api/summary?month=2026-10')).body;
  assert.equal(usdSummary.currency, 'USD');
  assert.equal(usdSummary.spentMinor, 133);
  assert.equal(usdSummary.todayPerUsd, null);

  assert.equal(
    (await call('GET', '/api/transactions/00000000-0000-0000-0000-000000000000')).status,
    404,
  );
  assert.equal((await call('GET', '/api/transactions/nope')).status, 404);
  assert.equal((await call('DELETE', `/api/accounts/${cash.id}`)).status, 409);
  const rates = await call('GET', '/api/rates?day=2026-10-03');
  assert.ok(
    rates.body.rates.some(
      (r: { currency: string; perUsd: number }) => r.currency === 'NGN' && r.perUsd === 1500,
    ),
  );

  const trackedOn = await call('PATCH', `/api/accounts/${cash.id}`, { tracked: true });
  assert.equal(trackedOn.body.account.status, 'waiting');
  assert.ok(trackedOn.body.account.trackingFrom);

  assert.equal((await call('POST', '/auth/logout')).status, 204);
  await db.close();
});

test('exports download as a file for the days asked for, and refuse a backwards range', async () => {
  const { call, raw } = await client();
  await call('POST', '/auth/dev', { email: 'dev@webspend.local' });
  const accounts = (await call('GET', '/api/accounts')).body.accounts as {
    id: string;
    bank: string;
  }[];
  const cash = accounts.find((a) => a.bank === 'cash')!;
  for (const [occurredAt, userDescription] of [
    ['2026-10-02T09:00:00+01:00', 'Bus fare'],
    ['2026-10-05T18:30:00+01:00', 'Groceries'],
    ['2026-09-28T12:00:00+01:00', 'Last month'],
  ]) {
    assert.equal(
      (
        await call('POST', '/api/transactions', {
          accountId: cash.id,
          occurredAt,
          type: 'expense',
          amountMinor: 250_000,
          currency: 'NGN',
          userDescription,
        })
      ).status,
      201,
    );
  }

  const csv = await raw('/api/exports?format=csv&from=2026-10-01&to=2026-10-31');
  assert.equal(csv.status, 200);
  assert.equal(csv.headers.get('content-type'), 'text/csv; charset=utf-8');
  assert.equal(
    csv.headers.get('content-disposition'),
    'attachment; filename="webspend-2026-10-01-to-2026-10-31.csv"',
  );
  const lines = (await csv.text()).replace('\uFEFF', '').trim().split('\r\n');
  assert.equal(lines.length, 3);
  assert.match(lines[1]!, /^2026-10-05,18:30,Expense,Groceries,/);
  assert.match(lines[2]!, /^2026-10-02,09:00,Expense,Bus fare,/);

  const pdf = await raw('/api/exports?format=pdf&from=2026-10-01&to=2026-10-31');
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal((await pdf.text()).slice(0, 5), '%PDF-');

  const backwards = await raw('/api/exports?format=csv&from=2026-10-31&to=2026-10-01');
  assert.equal(backwards.status, 400);
  assert.equal((await backwards.json()).error.message, 'from must not be after to');
  assert.equal((await raw('/api/exports?format=xlsx')).status, 400);
});

test('an inbox check is a no-op without a mailbox, so refresh never fails on it', async () => {
  const { call } = await client();
  await call('POST', '/auth/dev', { email: 'dev@webspend.local' });
  const poll = await call('POST', '/api/intake/poll');
  assert.equal(poll.status, 200);
  assert.deepEqual(poll.body, { polled: false, added: 0 });
});

test('when Google access to the inbox ends, each session is told once and then signed out', async () => {
  const { db, call } = await client();
  const signIn = await call('POST', '/auth/dev', { email: 'dev@webspend.local' });
  const userId = signIn.body.user.id;
  await db.query(`insert into mailbox_tokens (user_id, refresh_token) values ($1, 'refresh')`, [
    userId,
  ]);
  await db.query(
    `update accounts set tracked = true, tracking_from = '2026-10-01T00:00:00Z' where user_id = $1`,
    [userId],
  );
  const failingWith = (error: Error) => (): MailboxSource => ({
    listMessageIds: () => Promise.reject(error),
    fetchMessage: () => Promise.reject(error),
  });

  await pollAll(db, failingWith(new Error('google token refresh answered 503')), null);
  assert.equal((await call('GET', '/api/me')).status, 200);

  await pollAll(db, failingWith(new MailboxAccessEnded('invalid_grant')), null);
  const ended = await call('GET', '/api/me');
  assert.equal(ended.status, 401);
  assert.equal(ended.body.error.code, 'google_access_ended');
  assert.equal((await call('GET', '/api/me')).body.error.code, 'unauthenticated');
  const tokens = await db.query('select 1 from mailbox_tokens where user_id = $1', [userId]);
  assert.equal(tokens.length, 0);
});
