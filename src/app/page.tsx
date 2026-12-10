import Image from "next/image";
import Link from "next/link";
import styles from "./home.module.css";
import {
  getDailyIndex,
  getDailyReport,
  getRankedDigestGallery,
  getKnowledgeTopics,
  getQuestionItems,
  getTokenRankData,
  getTrustedKnowledgeItems,
} from "@/lib/data";
import { getTokenRankLeaderboard } from "@/lib/tokenRankStore";
import type {
  DailyIndexItem,
  DailyReport,
} from "@/lib/data";

const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

export const dynamic = "force-dynamic";

type AssetStats = {
  issueCount: number;
  topicCount: number;
  messageCount: number;
  insightCount: number;
  toolCount: number;
  contributorCount: number;
};

function formatDate(date: string) {
  const value = new Date(`${date}T00:00:00`);
  return `${value.getMonth() + 1}月${value.getDate()}日 · ${weekdays[value.getDay()]}`;
}

function compactNumber(value: number) {
  if (value >= 10000) return `${(value / 10000).toFixed(1)}万`;
  return value.toLocaleString("zh-CN");
}

function buildAssetStats(cards: DailyIndexItem[], reports: DailyReport[]): AssetStats {
  const tools = new Set<string>();
  const contributors = new Set<string>();
  let insightCount = 0;

  for (const report of reports) {
    for (const topic of report.topics) {
      insightCount += topic.key_insights.length;
      for (const tool of topic.tools_mentioned) tools.add(tool);
      for (const contributor of topic.contributors) contributors.add(contributor);
    }
  }

  return {
    issueCount: cards.length,
    topicCount: cards.reduce((sum, item) => sum + item.topic_count, 0),
    messageCount: cards.reduce((sum, item) => sum + item.total_messages, 0),
    insightCount,
    toolCount: tools.size,
    contributorCount: contributors.size,
  };
}

function SectionTitle({ title, href, action }: { title: string; href?: string; action?: string }) {
  return <header className={styles.heading}><h2>{title}</h2>{href && <Link href={href}>{action} →</Link>}</header>;
}

export default async function Home() {
  const dailyCards = getDailyIndex().sort((a, b) => b.date.localeCompare(a.date));
  const reports = dailyCards.map((card) => getDailyReport(card.date));
  const latest = dailyCards[0] ?? null;
  const latestReport = reports[0] ?? null;
  const gallery = latest && latestReport ? getRankedDigestGallery(latest.date, latestReport) : [];
  const topics = getKnowledgeTopics();
  const trustedItems = getTrustedKnowledgeItems().filter((item) => item.rating === "AAA");
  const questions = getQuestionItems();
  const tokenRankBase = getTokenRankData();
  const tokenRankLeaderboard = await getTokenRankLeaderboard({
    board: "total",
    range: "today",
    metric: "total",
  });
  const tokenRank = {
    ...tokenRankBase,
    entries: tokenRankLeaderboard.entries,
    totalMembers: tokenRankLeaderboard.totalMembers,
    updatedAt: tokenRankLeaderboard.updatedAt,
    aggregate: tokenRankLeaderboard.aggregate,
  };
  const stats = buildAssetStats(dailyCards, reports);
  const archiveCards = dailyCards.slice(1, 9);
  const latestTopics = latestReport?.topics.slice(0, 5) ?? [];
  const tokenRows = tokenRank.entries.slice(0, 8);

  if (!latest || !latestReport) return <p>暂无可展示内容</p>;
  const issueUrl = `/daily/${latest.date}`;

  return (
    <div className={styles.home}>
      <div className={styles.lead}>
        <section className={styles.hero}>
          <div className={styles.dateline}><i />最新一期 <time>{formatDate(latest.date)}</time></div>
          <h1>智能体先锋队<br /><em>社群日报</em></h1>
          <p>{latest.title}</p>
          <Link className={styles.primary} href={issueUrl}>阅读本期 <span>↗</span></Link>
          <dl className={styles.metrics}>
            {[[latest.total_messages, "本期消息"], [latest.active_members, "活跃成员"], [latest.topic_count, "讨论话题"]].map(([value, label]) =>
              <div key={label}><dt>{label}</dt><dd>{Number(value).toLocaleString("zh-CN")}</dd></div>)}
          </dl>
        </section>
        <section className={styles.board}>
          <SectionTitle title="今日精华" href={issueUrl} action="本期详情" />
          <div className={styles.caption}><span>社群 · 按活跃度排序</span><span>精华图</span></div>
          {gallery.map((image, index) => (
            <a className={styles.rank} key={image.key} href={image.src} target="_blank" rel="noopener noreferrer" aria-label={`打开${image.name}的精华图`}>
              <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
              <strong>{image.name}</strong>
              <Image src={image.src} width={54} height={34} unoptimized alt="" />
              <span aria-hidden="true">↗</span>
            </a>
          ))}
          {!gallery.length && <p>本期暂无已发布的精华图。</p>}
        </section>
      </div>

      <section className={styles.section}>
        <SectionTitle title="编辑精选 · 可信知识" href="/knowledge" action="全部知识" />
        <div className={styles.features}>
          {trustedItems.slice(0, 3).map(item => (
            <Link key={item.slug} href={`/knowledge/${item.slug}`}>
              <small><b>{item.rating}</b> {item.category}</small>
              <h3>{item.title}</h3><p>{item.summary}</p>
              <small>证据 {item.evidenceCount} · 来源 {item.sourceCount ?? item.evidenceCount} · 引用 {item.citationCount}</small>
            </Link>
          ))}
        </div>
      </section>

      <div className={styles.columns}>
        <div>
          <section className={styles.section}>
            <SectionTitle title="往期精华" href="/daily" action="全部期刊" />
            <div className={styles.archiveHead}><span>期刊 / 日期</span><span>消息</span><span>活跃成员</span><span>话题</span></div>
            {archiveCards.map(card => (
              <Link className={styles.archive} key={card.date} href={`/daily/${card.date}`}>
                <span><small>{formatDate(card.date)}</small><strong>{card.title}</strong></span>
                <span>{compactNumber(card.total_messages)}</span><span>{card.active_members}</span><span>{card.topic_count}</span>
              </Link>
            ))}
          </section>
          <section className={styles.section}>
            <SectionTitle title="本期弹药索引" href={issueUrl} action="查看本期" />
            {latestTopics.map(topic => <Link className={styles.entry} key={topic.title} href={issueUrl}><strong>{topic.title}</strong><small>{topic.tags.slice(0, 3).join(" · ")}</small></Link>)}
          </section>
        </div>
        <aside>
          <section className={styles.section}>
            <SectionTitle title="Token 消耗榜" href="/token-rank" action="完整榜单" />
            {tokenRows.map(row => <Link className={styles.score} key={row.userId} href="/token-rank"><small>{row.rank}</small><strong>{row.name}</strong><b>{compactNumber(row.score)}</b></Link>)}
            {!tokenRows.length && <small>{tokenRank.updatedAt || "暂无排行"}</small>}
          </section>
          <section className={styles.section}>
            <SectionTitle title="热门提问" href="/questions" action="全部提问" />
            {questions.slice(0, 3).map(q => <Link className={styles.entry} key={q.slug} href="/questions"><strong>{q.title}</strong><small>{q.answers} 个回答 · {q.votes}% 热度</small></Link>)}
          </section>
          <section className={styles.section}>
            <SectionTitle title="知识脉络" />
            <div className={styles.tags}>{topics.slice(0, 8).map(t => <Link key={t.slug} href={`/topics/${t.slug}`}>{t.name} <small>{t.count}</small></Link>)}</div>
          </section>
        </aside>
      </div>
      <dl className={styles.totals}>{[[stats.issueCount,"累计期刊"],[stats.topicCount,"话题索引"],[compactNumber(stats.messageCount),"累计消息"],[stats.insightCount,"高价值观点"],[stats.toolCount,"工具线索"],[stats.contributorCount,"贡献者"]].map(([value,label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </div>
  );
}
