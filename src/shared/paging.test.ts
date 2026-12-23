/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPage, pageCount, pageSlice, rangeLabel } from './paging.ts';

const games = { one: 'game', many: 'games' };

void test('pageCount never drops below one page', () => {
  assert.equal(pageCount(0, 3), 1);
  assert.equal(pageCount(3, 3), 1);
  assert.equal(pageCount(4, 3), 2);
  assert.equal(pageCount(9, 3), 3);
});

void test('clampPage keeps the page inside the list', () => {
  assert.equal(clampPage(-1, 5, 3), 0);
  assert.equal(clampPage(7, 5, 3), 1);
  assert.equal(clampPage(1, 0, 3), 0);
});

void test('pageSlice returns the right window, even for a stale page', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  assert.deepEqual(pageSlice(list, 0, 3), ['a', 'b', 'c']);
  assert.deepEqual(pageSlice(list, 1, 3), ['d', 'e']);
  assert.deepEqual(pageSlice(list, 4, 3), ['d', 'e']);
});

void test('rangeLabel reads naturally for every size', () => {
  assert.equal(rangeLabel(0, 3, 0, games), 'No games yet');
  assert.equal(rangeLabel(0, 3, 1, games), '1 game');
  assert.equal(rangeLabel(0, 3, 3, games), '3 games');
  assert.equal(rangeLabel(0, 3, 5, games), '1–3 of 5 games');
  assert.equal(rangeLabel(1, 3, 5, games), '4–5 of 5 games');
});
