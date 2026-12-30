import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, preloadFeatures } from "motion/react";

type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  formattedDate: string;
  cover?: string;
  coverAlt?: string;
  tags: string[];
};

type BlogExplorerMessages = {
  searchPlaceholder: string;
  filterTitle: string;
  topicsLabel: string;
  topicSearchPlaceholder: string;
  fewerFilters: string;
  noTopics: string;
  filterAll: string;
  moreFilters: string;
  sortLabel: string;
  sortNewest: string;
  sortOldest: string;
  resultsLabel: string;
  emptyTitle: string;
  emptyBody: string;
  clearFilters: string;
  previous: string;
  next: string;
  pageLabel: string;
  readCta: string;
};

interface Props {
  /** The page heading lives here so it can sit in the fixed column beside the list. */
  eyebrow: string;
  heading: string;
  intro: string;
  lang: "en" | "es";
  section?: "blog" | "videos";
  posts: BlogPost[];
  messages: BlogExplorerMessages;
}

const postsPerPage = 6;
const visibleTagLimit = 8;

// One spring for the list: quick, no overshoot.
const spring = { type: "spring", stiffness: 380, damping: 36, mass: 0.9 } as const;

export default function BlogExplorer({ eyebrow, heading, intro, lang, posts, messages, section = "blog" }: Props) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("all");
  const [showAllTags, setShowAllTags] = useState(false);
  const [tagQuery, setTagQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((post) => {
      post.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
    });

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag);
  }, [posts]);

  const visibleTags = tags.slice(0, visibleTagLimit);
  const hiddenTagCount = Math.max(0, tags.length - visibleTagLimit);
  const displayedTags = (showAllTags || tagQuery.trim() ? tags : visibleTags)
    .filter(tag => tag.toLowerCase().includes(tagQuery.trim().toLowerCase()));
  if (!tagQuery.trim() && activeTag !== "all" && !displayedTags.includes(activeTag)) {
    displayedTags.push(activeTag);
  }

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return posts
      .filter((post) => {
        const matchesTag = activeTag === "all" || post.tags.includes(activeTag);
        const searchable = [post.title, post.description, ...post.tags].join(" ").toLowerCase();
        const matchesQuery = !normalizedQuery || searchable.includes(normalizedQuery);

        return matchesTag && matchesQuery;
      })
      .sort((a, b) => {
        const first = new Date(a.date).getTime();
        const second = new Date(b.date).getTime();
        return sort === "newest" ? second - first : first - second;
      });
  }, [activeTag, posts, query, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / postsPerPage));
  const safePage = Math.min(page, totalPages);
  const visiblePosts = filteredPosts.slice((safePage - 1) * postsPerPage, safePage * postsPerPage);
  const firstVisible = filteredPosts.length === 0 ? 0 : (safePage - 1) * postsPerPage + 1;
  const lastVisible = Math.min(safePage * postsPerPage, filteredPosts.length);

  // The layout code loads on demand; fetch it now so the first filter change already animates.
  useEffect(() => {
    void preloadFeatures();
  }, []);

  function resetPage() {
    setPage(1);
  }

  function clearFilters() {
    setQuery("");
    setActiveTag("all");
    setShowAllTags(false);
    setTagQuery("");
    setSort("newest");
    setPage(1);
  }

  const filtering = query.trim() !== "" || activeTag !== "all" || sort !== "newest";
  const topics = [{ tag: "all", label: messages.filterAll, count: posts.length }].concat(
    displayedTags.map((tag) => ({ tag, label: tag, count: posts.filter((post) => post.tags.includes(tag)).length })),
  );

  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      <div className="reading">
        <aside className="reading-side">
          <p className="t-small reading-eyebrow">{eyebrow}</p>
          <h1 className="reading-title">{heading}</h1>
          <p className="reading-intro">{intro}</p>

          <label className="posts-search">
            <span className="sr-only">{messages.searchPlaceholder}</span>
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35m1.35-5.4a6.75 6.75 0 1 1-13.5 0 6.75 6.75 0 0 1 13.5 0Z" />
            </svg>
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                resetPage();
              }}
              placeholder={messages.searchPlaceholder}
              type="search"
            />
          </label>

          {tags.length > 0 && (
            <div className="topics">
              <h2 className="t-small">{messages.topicsLabel}</h2>
              {hiddenTagCount > 0 && (
                <input type="search" value={tagQuery} onChange={(event) => setTagQuery(event.target.value)} placeholder={messages.topicSearchPlaceholder} aria-label={messages.topicSearchPlaceholder} className="posts-topic-search" />
              )}
              <LayoutGroup id="topics">
                <div className="topics-list" role="group" aria-label={messages.topicsLabel}>
                  {topics.map(({ tag, label, count }) => (
                    <button key={tag} type="button" className="topic" onClick={() => { setActiveTag(tag); resetPage(); }} aria-pressed={activeTag === tag}>
                      {activeTag === tag && <motion.span layoutId="topic-marker" className="topic-marker" />}
                      <span className="topic-label">{label}</span>
                      <span className="topic-count">{count}</span>
                    </button>
                  ))}
                </div>
              </LayoutGroup>
              {displayedTags.length === 0 && <p className="t-small">{messages.noTopics}</p>}
              {hiddenTagCount > 0 && !tagQuery.trim() && (
                <button type="button" onClick={() => setShowAllTags((current) => !current)} aria-expanded={showAllTags} className="text-link t-small">
                  {showAllTags ? messages.fewerFilters : `${messages.moreFilters} (+${hiddenTagCount})`}
                </button>
              )}
            </div>
          )}
        </aside>

        <div className="reading-main">
          <div className="posts-bar">
            <p className="t-small posts-count" aria-live="polite">
              {messages.resultsLabel
                .replace("{start}", String(firstVisible))
                .replace("{end}", String(lastVisible))
                .replace("{total}", String(filteredPosts.length))}
            </p>
            <LayoutGroup id="sort">
              <fieldset className="posts-sort">
                <legend className="sr-only">{messages.sortLabel}</legend>
                {(["newest", "oldest"] as const).map((value) => (
                  <button key={value} type="button" aria-pressed={sort === value} onClick={() => { setSort(value); resetPage(); }}>
                    {value === "newest" ? messages.sortNewest : messages.sortOldest}
                    {sort === value && <motion.span layoutId="sort-marker" className="sort-marker" />}
                  </button>
                ))}
              </fieldset>
            </LayoutGroup>
          </div>

          <div className="posts-list">
            <AnimatePresence mode="popLayout" initial>
              {visiblePosts.map((post, index) => {
                const lead = index === 0 && safePage === 1 && !filtering;
                return (
                  <motion.article
                    key={post.slug}
                    layout
                    className={lead ? "post post-lead" : "post"}
                    initial={{ opacity: 0, y: 28 }}
                    animate={{ opacity: 1, y: 0, transition: { ...spring, delay: Math.min(index * 0.07, 0.42) } }}
                    exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.16 } }}
                  >
                    <a href={`/${lang}/${section}/${post.slug}/`} className="post-link">
                      {post.cover && (
                        <motion.div layout="position" className="post-cover">
                          <img src={post.cover} alt={post.coverAlt ?? ""} loading={lead ? "eager" : "lazy"} decoding="async" />
                        </motion.div>
                      )}
                      <motion.div layout="position" className="post-text">
                        <p className="post-meta">
                          <time dateTime={post.date}>{post.formattedDate}</time>
                          {post.tags.length > 0 && <span>{post.tags.join(", ")}</span>}
                        </p>
                        <h2 className="post-title">{post.title}</h2>
                        <p className="post-description">{post.description}</p>
                        <span className="post-read">{messages.readCta}</span>
                      </motion.div>
                    </a>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>

          {visiblePosts.length === 0 && (
            <motion.div className="posts-empty" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <h2 className="t-heading">{messages.emptyTitle}</h2>
              <p className="t-body">{messages.emptyBody}</p>
              <button type="button" onClick={clearFilters} className="btn">
                {messages.clearFilters}
              </button>
            </motion.div>
          )}

          {filteredPosts.length > postsPerPage && (
            <nav className="posts-pages" aria-label={messages.pageLabel}>
              <p className="t-small">
                {messages.pageLabel} {safePage} / {totalPages}
              </p>
              <div>
                <button type="button" className="chip" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage === 1}>
                  {messages.previous}
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                  <button key={pageNumber} type="button" className="chip" onClick={() => setPage(pageNumber)} aria-pressed={pageNumber === safePage} aria-current={pageNumber === safePage ? "page" : undefined}>
                    {pageNumber}
                  </button>
                ))}
                <button type="button" className="chip" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={safePage === totalPages}>
                  {messages.next}
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
