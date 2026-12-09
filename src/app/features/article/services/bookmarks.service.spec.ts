import 'zone.js';
import 'zone.js/testing';
import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { Article } from '../models/article.model';
import { BOOKMARKS_STORAGE_KEY, BookmarkService, BookmarkedArticle } from './bookmarks.service';

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  slug: 'angular-signals-guide',
  title: 'Mastering Angular Signals',
  description: 'A practical guide to zoneless reactivity in Angular 21.',
  body: 'Full body text',
  tagList: ['angular', 'signals', 'frontend'],
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  favorited: false,
  favoritesCount: 5,
  author: {
    username: 'jane_doe',
    bio: 'Frontend engineer',
    image: 'https://example.com/jane.png',
    following: false,
  },
  ...overrides,
});

describe('BookmarkService', () => {
  let service: BookmarkService;
  let storageData: Record<string, string>;

  beforeAll(() => {
    try {
      getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
    } catch {
      // Test environment may already be initialized by another spec
    }
  });

  beforeEach(() => {
    storageData = {};
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: (key: string) => (key in storageData ? storageData[key] : null),
        setItem: (key: string, value: string) => {
          storageData[key] = value;
        },
        removeItem: (key: string) => {
          delete storageData[key];
        },
        clear: () => {
          storageData = {};
        },
      },
      writable: true,
      configurable: true,
    });

    TestBed.configureTestingModule({
      providers: [BookmarkService],
    });
    service = TestBed.inject(BookmarkService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('starts empty when localStorage has no saved bookmarks', () => {
    expect(service.bookmarks()).toEqual([]);
    expect(service.count()).toBe(0);
    expect(service.isBookmarked('angular-signals-guide')).toBe(false);
  });

  it('toggles an article on and off and updates count reactively', () => {
    const article = makeArticle();

    const added = service.toggle(article);
    expect(added).toBe(true);
    expect(service.isBookmarked(article.slug)).toBe(true);
    expect(service.count()).toBe(1);
    expect(service.bookmarks()[0]).toEqual({
      slug: article.slug,
      title: article.title,
      description: article.description,
      authorUsername: article.author.username,
      authorImage: article.author.image,
      tagList: article.tagList,
      createdAt: article.createdAt,
    });

    const removed = service.toggle(article);
    expect(removed).toBe(false);
    expect(service.isBookmarked(article.slug)).toBe(false);
    expect(service.count()).toBe(0);
  });

  it('persists bookmarks in localStorage and hydrates them on reload', () => {
    const first = makeArticle({ slug: 'first-post', title: 'First Post' });
    const second = makeArticle({ slug: 'second-post', title: 'Second Post' });

    service.toggle(first);
    service.toggle(second);

    const raw = storageData[BOOKMARKS_STORAGE_KEY];
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw) as BookmarkedArticle[];
    expect(parsed.map(item => item.slug)).toEqual(['second-post', 'first-post']);

    // Simulate a fresh app reload with a new TestBed/service instance
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [BookmarkService],
    });
    const reloadedService = TestBed.inject(BookmarkService);

    expect(reloadedService.count()).toBe(2);
    expect(reloadedService.isBookmarked('first-post')).toBe(true);
    expect(reloadedService.isBookmarked('second-post')).toBe(true);
  });

  it('removes a single bookmark by slug without affecting others', () => {
    service.toggle(makeArticle({ slug: 'keep-me', title: 'Keep Me' }));
    service.toggle(makeArticle({ slug: 'drop-me', title: 'Drop Me' }));

    service.remove('drop-me');

    expect(service.count()).toBe(1);
    expect(service.isBookmarked('keep-me')).toBe(true);
    expect(service.isBookmarked('drop-me')).toBe(false);
  });

  it('clears all bookmarks and removes the localStorage entry', () => {
    service.toggle(makeArticle({ slug: 'a-1', title: 'Article 1' }));
    service.toggle(makeArticle({ slug: 'a-2', title: 'Article 2' }));
    expect(service.count()).toBe(2);

    service.clearAll();

    expect(service.count()).toBe(0);
    expect(service.bookmarks()).toEqual([]);
    expect(storageData[BOOKMARKS_STORAGE_KEY]).toBeUndefined();
  });

  it('handles corrupted localStorage JSON gracefully', () => {
    storageData[BOOKMARKS_STORAGE_KEY] = '{not valid json';

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [BookmarkService],
    });
    const freshService = TestBed.inject(BookmarkService);

    expect(freshService.bookmarks()).toEqual([]);
    expect(freshService.count()).toBe(0);
  });

  it('filters bookmarks by title, description, tag, or author username (case-insensitive)', () => {
    service.toggle(
      makeArticle({
        slug: 'rxjs-patterns',
        title: 'RxJS Patterns',
        description: 'Reactive streams explained',
        tagList: ['rxjs', 'reactive'],
        author: { username: 'alice', bio: '', image: '', following: false },
      }),
    );
    service.toggle(
      makeArticle({
        slug: 'vitest-testing',
        title: 'Fast Unit Testing',
        description: 'Testing Angular with Vitest',
        tagList: ['testing', 'vitest'],
        author: { username: 'bob_dev', bio: '', image: '', following: false },
      }),
    );

    expect(service.filter('')).toHaveLength(2);
    expect(service.filter('   ')).toHaveLength(2);
    expect(service.filter('RXJS').map(item => item.slug)).toEqual(['rxjs-patterns']);
    expect(service.filter('vitest').map(item => item.slug)).toEqual(['vitest-testing']);
    expect(service.filter('reactive').map(item => item.slug)).toEqual(['rxjs-patterns']);
    expect(service.filter('bob_dev').map(item => item.slug)).toEqual(['vitest-testing']);
    expect(service.filter('streams').map(item => item.slug)).toEqual(['rxjs-patterns']);
    expect(service.filter('nonexistent-keyword')).toEqual([]);
  });
});
