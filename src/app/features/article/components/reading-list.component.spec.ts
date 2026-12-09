import 'zone.js';
import 'zone.js/testing';
import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { TestBed, getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import { provideRouter } from '@angular/router';
import { ReadingListComponent } from './reading-list.component';
import { BookmarkService } from '../services/bookmarks.service';
import { Article } from '../models/article.model';

const makeArticle = (overrides: Partial<Article> = {}): Article => ({
  slug: 'default-slug',
  title: 'Default Title',
  description: 'Default description',
  body: 'Body',
  tagList: ['general'],
  createdAt: '2026-01-20T00:00:00.000Z',
  updatedAt: '2026-01-20T00:00:00.000Z',
  favorited: false,
  favoritesCount: 0,
  author: {
    username: 'author1',
    bio: '',
    image: '',
    following: false,
  },
  ...overrides,
});

describe('ReadingListComponent', () => {
  let bookmarkService: BookmarkService;
  let storageData: Record<string, string>;

  beforeAll(() => {
    try {
      getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
    } catch {
      // Test environment may already be initialized
    }
  });

  beforeEach(async () => {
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

    await TestBed.configureTestingModule({
      imports: [ReadingListComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    bookmarkService = TestBed.inject(BookmarkService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('shows the empty state when no bookmarks are saved', () => {
    const fixture = TestBed.createComponent(ReadingListComponent);
    fixture.detectChanges();

    const emptyEl = fixture.nativeElement.querySelector('[data-testid="reading-list-empty"]');
    const clearBtn = fixture.nativeElement.querySelector('[data-testid="clear-bookmarks-button"]') as HTMLButtonElement;

    expect(emptyEl).toBeTruthy();
    expect(clearBtn.disabled).toBe(true);
  });

  it('filters saved articles in real time by title, description, tag, or author', () => {
    bookmarkService.toggle(
      makeArticle({
        slug: 'angular-routing',
        title: 'Angular Routing Deep Dive',
        description: 'Learn standalone route guards',
        tagList: ['angular', 'router'],
        author: { username: 'elena', bio: '', image: '', following: false },
      }),
    );
    bookmarkService.toggle(
      makeArticle({
        slug: 'css-grid-tips',
        title: 'CSS Grid Layout Tips',
        description: 'Responsive layouts made easy',
        tagList: ['css', 'design'],
        author: { username: 'marcus', bio: '', image: '', following: false },
      }),
    );

    const fixture = TestBed.createComponent(ReadingListComponent);
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector('[data-testid="reading-list-search"]') as HTMLInputElement;

    expect(fixture.nativeElement.querySelectorAll('[data-testid="reading-list-item"]')).toHaveLength(2);

    // Filter by tag
    searchInput.value = 'router';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="reading-list-item"]')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('Angular Routing Deep Dive');

    // Filter by author
    searchInput.value = 'marcus';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="reading-list-item"]')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('CSS Grid Layout Tips');

    // No matches
    searchInput.value = 'graphql';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('[data-testid="reading-list-item"]')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[data-testid="reading-list-no-results"]')).toBeTruthy();
  });

  it('clears all bookmarks and resets search query when Clear All is clicked', () => {
    bookmarkService.toggle(makeArticle({ slug: 'one', title: 'Article One' }));
    bookmarkService.toggle(makeArticle({ slug: 'two', title: 'Article Two' }));

    const fixture = TestBed.createComponent(ReadingListComponent);
    fixture.detectChanges();

    const searchInput = fixture.nativeElement.querySelector('[data-testid="reading-list-search"]') as HTMLInputElement;
    searchInput.value = 'One';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const clearBtn = fixture.nativeElement.querySelector('[data-testid="clear-bookmarks-button"]') as HTMLButtonElement;
    expect(clearBtn.disabled).toBe(false);
    clearBtn.click();
    fixture.detectChanges();

    expect(bookmarkService.count()).toBe(0);
    expect(fixture.componentInstance.searchQuery()).toBe('');
    expect(fixture.nativeElement.querySelector('[data-testid="reading-list-empty"]')).toBeTruthy();
  });
});
