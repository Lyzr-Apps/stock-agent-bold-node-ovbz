'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule, cronToHuman, listSchedules, triggerScheduleNow } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { FiTrendingUp, FiTrendingDown, FiMail, FiSettings, FiClock, FiBarChart2, FiAlertTriangle, FiCheckCircle, FiRefreshCw, FiPlus, FiX, FiChevronDown, FiChevronUp, FiCalendar, FiPause, FiPlay, FiHome, FiActivity, FiTarget, FiFileText, FiSend, FiSearch, FiStar, FiInfo, FiLoader } from 'react-icons/fi'

// ============================================================================
// Constants
// ============================================================================

const MANAGER_AGENT_ID = '699464f261d07f7436733446'
const EMAIL_AGENT_ID = '69946502bb550b954ad54c34'
const SCHEDULE_ID = '69946508399dfadeac378a4f'

const AGENTS = [
  { id: MANAGER_AGENT_ID, name: 'Stock Analysis Coordinator', desc: 'Coordinates sub-agents for comprehensive portfolio analysis' },
  { id: EMAIL_AGENT_ID, name: 'Email Delivery Agent', desc: 'Sends analysis reports via Gmail' },
]

// ============================================================================
// Types
// ============================================================================

interface PortfolioOverview {
  total_stocks?: string
  overall_sentiment?: string
  top_gainer?: string
  top_gainer_change?: string
  top_loser?: string
  top_loser_change?: string
  summary?: string
}

interface StockAnalysis {
  ticker?: string
  company_name?: string
  current_price?: string
  daily_change?: string
  daily_change_pct?: string
  volume?: string
  rsi?: string
  macd?: string
  ma_50?: string
  ma_200?: string
  technical_outlook?: string
  top_news?: string
  news_sentiment?: string
  analyst_consensus?: string
  price_target?: string
  recent_rating_changes?: string
  key_alerts?: string
}

interface KeyAlert {
  type?: string
  ticker?: string
  message?: string
  severity?: string
}

interface ReportData {
  report_date?: string
  report_time?: string
  portfolio_overview?: PortfolioOverview
  stock_analyses?: StockAnalysis[]
  key_alerts?: KeyAlert[]
  market_context?: string
}

interface HistoryEntry {
  date: string
  report: ReportData
}

interface AppSettings {
  tickers: string[]
  email: string
  showTechnicals: boolean
  showNews: boolean
  showAnalyst: boolean
  showAlerts: boolean
}

// ============================================================================
// Sample Data
// ============================================================================

const SAMPLE_REPORT: ReportData = {
  report_date: '2026-02-17',
  report_time: '07:00 AM EST',
  portfolio_overview: {
    total_stocks: '5',
    overall_sentiment: 'Bullish',
    top_gainer: 'NVDA',
    top_gainer_change: '+4.32%',
    top_loser: 'TSLA',
    top_loser_change: '-1.87%',
    summary: 'The portfolio is showing overall strength with 4 out of 5 stocks in positive territory. Technology sector leads gains driven by strong AI chip demand. Tesla continues facing pressure from increased EV competition in the Chinese market.',
  },
  stock_analyses: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      current_price: '$198.45',
      daily_change: '+$2.15',
      daily_change_pct: '+1.10%',
      volume: '52.3M',
      rsi: '58.4',
      macd: 'Bullish crossover',
      ma_50: '$192.30',
      ma_200: '$181.50',
      technical_outlook: 'Bullish',
      top_news: 'Apple announces Vision Pro expansion to 8 new markets. Q1 services revenue hits record $23.1B. New AI features driving iPhone 16 upgrade cycle.',
      news_sentiment: 'Positive',
      analyst_consensus: 'Overweight',
      price_target: '$215.00',
      recent_rating_changes: 'Morgan Stanley raised PT to $220 from $205. Jefferies maintains Buy.',
      key_alerts: 'Trading above 50-day MA. RSI approaching overbought territory.',
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corporation',
      current_price: '$875.20',
      daily_change: '+$36.25',
      daily_change_pct: '+4.32%',
      volume: '78.1M',
      rsi: '72.1',
      macd: 'Strong bullish momentum',
      ma_50: '$812.60',
      ma_200: '$695.40',
      technical_outlook: 'Bullish',
      top_news: 'NVIDIA unveils next-gen Blackwell Ultra chips. Data center revenue surges 280% YoY. Major cloud providers expand GPU orders.',
      news_sentiment: 'Positive',
      analyst_consensus: 'Strong Buy',
      price_target: '$950.00',
      recent_rating_changes: 'Goldman Sachs raises PT to $960. BofA reiterates Buy with $920 target.',
      key_alerts: 'RSI in overbought territory at 72.1. Volume 40% above average.',
    },
    {
      ticker: 'MSFT',
      company_name: 'Microsoft Corporation',
      current_price: '$425.80',
      daily_change: '+$5.60',
      daily_change_pct: '+1.33%',
      volume: '28.4M',
      rsi: '55.2',
      macd: 'Neutral with bullish bias',
      ma_50: '$418.90',
      ma_200: '$395.20',
      technical_outlook: 'Neutral',
      top_news: 'Azure cloud revenue grows 31% driven by AI services. Copilot enterprise adoption accelerates. New partnership with OpenAI for GPT-5 integration.',
      news_sentiment: 'Positive',
      analyst_consensus: 'Buy',
      price_target: '$460.00',
      recent_rating_changes: 'Wedbush maintains Outperform with $475 target. UBS upgrades to Buy.',
      key_alerts: 'Approaching 52-week high. Cloud segment growth rate accelerating.',
    },
    {
      ticker: 'TSLA',
      company_name: 'Tesla, Inc.',
      current_price: '$241.30',
      daily_change: '-$4.60',
      daily_change_pct: '-1.87%',
      volume: '95.2M',
      rsi: '42.8',
      macd: 'Bearish divergence',
      ma_50: '$252.10',
      ma_200: '$238.90',
      technical_outlook: 'Bearish',
      top_news: 'Tesla faces increasing competition in China from BYD. Cybertruck production ramp slower than expected. FSD v13 receives mixed reviews from beta testers.',
      news_sentiment: 'Negative',
      analyst_consensus: 'Hold',
      price_target: '$265.00',
      recent_rating_changes: 'JP Morgan downgrades to Neutral from Overweight. Bernstein maintains Underperform.',
      key_alerts: 'Trading below 50-day MA. Bearish MACD divergence signals potential further decline.',
    },
    {
      ticker: 'GOOGL',
      company_name: 'Alphabet Inc.',
      current_price: '$175.90',
      daily_change: '+$1.85',
      daily_change_pct: '+1.06%',
      volume: '31.7M',
      rsi: '52.6',
      macd: 'Neutral',
      ma_50: '$172.40',
      ma_200: '$158.30',
      technical_outlook: 'Neutral',
      top_news: 'Google Gemini 2.0 Pro receives positive industry reviews. YouTube ad revenue beats estimates. Cloud division turns profitable for third consecutive quarter.',
      news_sentiment: 'Positive',
      analyst_consensus: 'Buy',
      price_target: '$195.00',
      recent_rating_changes: 'Citi raises PT to $200 from $185. Barclays reiterates Overweight.',
      key_alerts: 'Consolidating near 50-day MA. Earnings report in 2 weeks.',
    },
  ],
  key_alerts: [
    { type: 'Technical', ticker: 'NVDA', message: 'RSI at 72.1 indicates overbought conditions. Consider taking partial profits.', severity: 'high' },
    { type: 'Price', ticker: 'TSLA', message: 'Broke below 50-day moving average. Bearish momentum increasing.', severity: 'high' },
    { type: 'Earnings', ticker: 'GOOGL', message: 'Earnings report in 2 weeks. Options implied volatility rising.', severity: 'medium' },
    { type: 'News', ticker: 'AAPL', message: 'Vision Pro international expansion could boost services revenue.', severity: 'low' },
  ],
  market_context: '## Market Overview\n\nThe S&P 500 is trading at **5,985**, up **0.72%** on the day. The Nasdaq Composite leads with a **1.15%** gain, driven by semiconductor strength. The Dow Jones is up **0.35%**.\n\n### Key Macro Factors\n- **Fed Watch**: Markets pricing in 82% probability of rate hold at March meeting\n- **10Y Treasury**: Yield at 4.28%, down 3bps\n- **VIX**: 14.2, indicating low volatility environment\n- **Dollar Index**: DXY at 104.5, modestly weaker\n\n### Sector Performance\n- **Technology**: +1.8% (leading)\n- **Healthcare**: +0.6%\n- **Financials**: +0.4%\n- **Energy**: -0.3% (lagging)\n- **Utilities**: -0.1%',
}

// ============================================================================
// Markdown Renderer
// ============================================================================

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm font-sans">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm font-sans">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm font-sans">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ============================================================================
// Helper Components
// ============================================================================

function SeverityBadge({ severity }: { severity?: string }) {
  const s = (severity ?? '').toLowerCase()
  if (s === 'high') return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-sans font-medium bg-red-100 text-red-700 border border-red-200">High</span>
  if (s === 'medium') return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-sans font-medium bg-amber-100 text-amber-700 border border-amber-200">Medium</span>
  return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-sans font-medium bg-green-100 text-green-700 border border-green-200">Low</span>
}

function SentimentBadge({ sentiment }: { sentiment?: string }) {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('positive') || s.includes('bullish')) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-sans font-medium bg-green-100 text-green-700 border border-green-200"><FiTrendingUp className="w-3 h-3" />{sentiment}</span>
  if (s.includes('negative') || s.includes('bearish')) return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-sans font-medium bg-red-100 text-red-700 border border-red-200"><FiTrendingDown className="w-3 h-3" />{sentiment}</span>
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-sans font-medium bg-amber-100 text-amber-700 border border-amber-200"><FiActivity className="w-3 h-3" />{sentiment ?? 'Neutral'}</span>
}

function OutlookBadge({ outlook }: { outlook?: string }) {
  const o = (outlook ?? '').toLowerCase()
  if (o.includes('bullish')) return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-sans font-semibold bg-green-600 text-white"><FiTrendingUp className="w-3 h-3" />Bullish</span>
  if (o.includes('bearish')) return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-sans font-semibold bg-red-600 text-white"><FiTrendingDown className="w-3 h-3" />Bearish</span>
  return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-sans font-semibold bg-amber-600 text-white"><FiActivity className="w-3 h-3" />Neutral</span>
}

function SkeletonCard() {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-6 shadow-sm animate-pulse">
      <div className="h-5 bg-[hsl(var(--muted))] rounded w-1/3 mb-4" />
      <div className="space-y-3">
        <div className="h-4 bg-[hsl(var(--muted))] rounded w-full" />
        <div className="h-4 bg-[hsl(var(--muted))] rounded w-5/6" />
        <div className="h-4 bg-[hsl(var(--muted))] rounded w-2/3" />
      </div>
    </div>
  )
}

function SkeletonRow() {
  return (
    <div className="flex gap-4 animate-pulse py-3">
      <div className="h-4 bg-[hsl(var(--muted))] rounded w-16" />
      <div className="h-4 bg-[hsl(var(--muted))] rounded w-32" />
      <div className="h-4 bg-[hsl(var(--muted))] rounded w-20" />
      <div className="h-4 bg-[hsl(var(--muted))] rounded w-16" />
      <div className="h-4 bg-[hsl(var(--muted))] rounded w-20" />
    </div>
  )
}

// ============================================================================
// Dashboard Sub-Components
// ============================================================================

function PortfolioTiles({ overview }: { overview?: PortfolioOverview }) {
  const topGainerChange = overview?.top_gainer_change ?? ''
  const topLoserChange = overview?.top_loser_change ?? ''

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiBarChart2 className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <span className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Total Stocks</span>
        </div>
        <p className="text-3xl font-serif font-bold text-[hsl(var(--foreground))]">{overview?.total_stocks ?? '--'}</p>
      </div>

      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-[hsl(var(--accent))/0.15] flex items-center justify-center">
            <FiActivity className="w-4 h-4 text-[hsl(var(--accent))]" />
          </div>
          <span className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Sentiment</span>
        </div>
        <div className="mt-1"><SentimentBadge sentiment={overview?.overall_sentiment} /></div>
      </div>

      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-green-100 flex items-center justify-center">
            <FiTrendingUp className="w-4 h-4 text-green-600" />
          </div>
          <span className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Top Gainer</span>
        </div>
        <p className="text-xl font-serif font-bold text-[hsl(var(--foreground))]">{overview?.top_gainer ?? '--'}</p>
        <p className="text-sm font-sans text-green-600 font-medium">{topGainerChange || '--'}</p>
      </div>

      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-5 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 rounded-lg bg-red-100 flex items-center justify-center">
            <FiTrendingDown className="w-4 h-4 text-red-600" />
          </div>
          <span className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Top Loser</span>
        </div>
        <p className="text-xl font-serif font-bold text-[hsl(var(--foreground))]">{overview?.top_loser ?? '--'}</p>
        <p className="text-sm font-sans text-red-600 font-medium">{topLoserChange || '--'}</p>
      </div>
    </div>
  )
}

function PriceTechnicalsCard({ stocks, expanded, onToggle }: { stocks: StockAnalysis[]; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiBarChart2 className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))]">Price & Technical Indicators</h3>
        </div>
        {expanded ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
      </button>
      {expanded && (
        <div className="px-5 pb-5 overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-[hsl(var(--border))/0.3]">
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Ticker</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Company</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Price</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Change %</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Volume</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">RSI</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">MACD</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">MA50</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">MA200</th>
                <th className="text-center py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Outlook</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((stock, idx) => {
                const changePct = stock?.daily_change_pct ?? ''
                const isPositive = changePct.includes('+') || (!changePct.includes('-') && parseFloat(changePct) > 0)
                const isNegative = changePct.includes('-')
                return (
                  <tr key={idx} className="border-b border-[hsl(var(--border))/0.15] hover:bg-[hsl(var(--muted))/0.2] transition-colors">
                    <td className="py-3 px-2 font-semibold text-[hsl(var(--primary))]">{stock?.ticker ?? '--'}</td>
                    <td className="py-3 px-2 text-[hsl(var(--foreground))]">{stock?.company_name ?? '--'}</td>
                    <td className="py-3 px-2 text-right font-medium">{stock?.current_price ?? '--'}</td>
                    <td className={`py-3 px-2 text-right font-medium ${isPositive ? 'text-green-600' : isNegative ? 'text-red-600' : ''}`}>{changePct || '--'}</td>
                    <td className="py-3 px-2 text-right text-[hsl(var(--muted-foreground))]">{stock?.volume ?? '--'}</td>
                    <td className="py-3 px-2 text-right">{stock?.rsi ?? '--'}</td>
                    <td className="py-3 px-2 text-xs">{stock?.macd ?? '--'}</td>
                    <td className="py-3 px-2 text-right text-[hsl(var(--muted-foreground))]">{stock?.ma_50 ?? '--'}</td>
                    <td className="py-3 px-2 text-right text-[hsl(var(--muted-foreground))]">{stock?.ma_200 ?? '--'}</td>
                    <td className="py-3 px-2 text-center"><OutlookBadge outlook={stock?.technical_outlook} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function NewsEventsCard({ stocks, expanded, onToggle }: { stocks: StockAnalysis[]; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--accent))/0.15] flex items-center justify-center">
            <FiFileText className="w-4 h-4 text-[hsl(var(--accent))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))]">News & Events</h3>
        </div>
        {expanded ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
      </button>
      {expanded && (
        <div className="px-5 pb-5 space-y-4">
          {stocks.map((stock, idx) => (
            <div key={idx} className="border border-[hsl(var(--border))/0.2] rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold font-serif text-[hsl(var(--primary))]">{stock?.ticker ?? '--'}</span>
                  <span className="text-sm font-sans text-[hsl(var(--muted-foreground))]">{stock?.company_name ?? ''}</span>
                </div>
                <SentimentBadge sentiment={stock?.news_sentiment} />
              </div>
              <div className="text-sm font-sans text-[hsl(var(--foreground))] leading-relaxed">
                {renderMarkdown(stock?.top_news ?? 'No news available')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function AnalystRatingsCard({ stocks, expanded, onToggle }: { stocks: StockAnalysis[]; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiStar className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))]">Analyst Ratings</h3>
        </div>
        {expanded ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
      </button>
      {expanded && (
        <div className="px-5 pb-5 overflow-x-auto">
          <table className="w-full text-sm font-sans">
            <thead>
              <tr className="border-b border-[hsl(var(--border))/0.3]">
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Ticker</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Consensus</th>
                <th className="text-right py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Price Target</th>
                <th className="text-left py-3 px-2 text-xs font-semibold text-[hsl(var(--muted-foreground))] uppercase tracking-wider">Recent Changes</th>
              </tr>
            </thead>
            <tbody>
              {stocks.map((stock, idx) => (
                <tr key={idx} className="border-b border-[hsl(var(--border))/0.15] hover:bg-[hsl(var(--muted))/0.2] transition-colors">
                  <td className="py-3 px-2">
                    <span className="font-semibold text-[hsl(var(--primary))]">{stock?.ticker ?? '--'}</span>
                    <span className="text-xs text-[hsl(var(--muted-foreground))] ml-2">{stock?.company_name ?? ''}</span>
                  </td>
                  <td className="py-3 px-2"><SentimentBadge sentiment={stock?.analyst_consensus} /></td>
                  <td className="py-3 px-2 text-right font-medium">{stock?.price_target ?? '--'}</td>
                  <td className="py-3 px-2 text-xs text-[hsl(var(--foreground))] max-w-xs">{stock?.recent_rating_changes ?? '--'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function AlertsCard({ alerts, expanded, onToggle }: { alerts: KeyAlert[]; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
            <FiAlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))]">Key Alerts</h3>
          {alerts.length > 0 && (
            <span className="bg-red-100 text-red-700 text-xs font-sans font-medium px-2 py-0.5 rounded-full">{alerts.length}</span>
          )}
        </div>
        {expanded ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
      </button>
      {expanded && (
        <div className="px-5 pb-5 space-y-3">
          {alerts.length === 0 && <p className="text-sm font-sans text-[hsl(var(--muted-foreground))]">No active alerts.</p>}
          {alerts.map((alert, idx) => (
            <div key={idx} className="flex items-start gap-3 p-3 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
              <FiAlertTriangle className={`w-4 h-4 mt-0.5 flex-shrink-0 ${(alert?.severity ?? '').toLowerCase() === 'high' ? 'text-red-500' : (alert?.severity ?? '').toLowerCase() === 'medium' ? 'text-amber-500' : 'text-green-500'}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold font-serif text-sm text-[hsl(var(--primary))]">{alert?.ticker ?? '--'}</span>
                  <span className="text-xs font-sans text-[hsl(var(--muted-foreground))]">{alert?.type ?? ''}</span>
                  <SeverityBadge severity={alert?.severity} />
                </div>
                <p className="text-sm font-sans text-[hsl(var(--foreground))]">{alert?.message ?? ''}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function MarketContextCard({ context, expanded, onToggle }: { context?: string; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--accent))/0.15] flex items-center justify-center">
            <FiActivity className="w-4 h-4 text-[hsl(var(--accent))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))]">Market Context</h3>
        </div>
        {expanded ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
      </button>
      {expanded && (
        <div className="px-5 pb-5">
          {renderMarkdown(context ?? 'No market context available.')}
        </div>
      )}
    </div>
  )
}

function ReportDisplay({ report, settings }: { report: ReportData; settings: AppSettings }) {
  const [techExpanded, setTechExpanded] = useState(true)
  const [newsExpanded, setNewsExpanded] = useState(true)
  const [analystExpanded, setAnalystExpanded] = useState(true)
  const [alertsExpanded, setAlertsExpanded] = useState(true)
  const [marketExpanded, setMarketExpanded] = useState(true)

  const stocks = Array.isArray(report?.stock_analyses) ? report.stock_analyses : []
  const alerts = Array.isArray(report?.key_alerts) ? report.key_alerts : []

  return (
    <div className="space-y-4">
      <PortfolioTiles overview={report?.portfolio_overview} />

      {report?.portfolio_overview?.summary && (
        <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-5">
          <p className="text-sm font-sans text-[hsl(var(--foreground))] leading-relaxed">{report.portfolio_overview.summary}</p>
        </div>
      )}

      {settings.showTechnicals && stocks.length > 0 && (
        <PriceTechnicalsCard stocks={stocks} expanded={techExpanded} onToggle={() => setTechExpanded(!techExpanded)} />
      )}

      {settings.showNews && stocks.length > 0 && (
        <NewsEventsCard stocks={stocks} expanded={newsExpanded} onToggle={() => setNewsExpanded(!newsExpanded)} />
      )}

      {settings.showAnalyst && stocks.length > 0 && (
        <AnalystRatingsCard stocks={stocks} expanded={analystExpanded} onToggle={() => setAnalystExpanded(!analystExpanded)} />
      )}

      {settings.showAlerts && (
        <AlertsCard alerts={alerts} expanded={alertsExpanded} onToggle={() => setAlertsExpanded(!alertsExpanded)} />
      )}

      <MarketContextCard context={report?.market_context} expanded={marketExpanded} onToggle={() => setMarketExpanded(!marketExpanded)} />
    </div>
  )
}

// ============================================================================
// Report History Screen
// ============================================================================

function HistoryScreen({ history, settings }: { history: HistoryEntry[]; settings: AppSettings }) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')

  const filtered = history.filter(entry => {
    if (!searchTerm) return true
    const d = entry.report
    const searchLower = searchTerm.toLowerCase()
    return (
      (d?.report_date ?? '').toLowerCase().includes(searchLower) ||
      (d?.portfolio_overview?.overall_sentiment ?? '').toLowerCase().includes(searchLower) ||
      (d?.portfolio_overview?.top_gainer ?? '').toLowerCase().includes(searchLower)
    )
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(var(--muted-foreground))]" />
          <input
            type="text"
            placeholder="Search reports by date, sentiment..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[hsl(var(--border))/0.3] bg-[hsl(var(--card))] text-sm font-sans focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))/0.3]"
          />
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-12 text-center shadow-sm">
          <FiCalendar className="w-12 h-12 text-[hsl(var(--muted-foreground))] mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-serif font-semibold text-[hsl(var(--foreground))] mb-2">No Reports Found</h3>
          <p className="text-sm font-sans text-[hsl(var(--muted-foreground))]">
            {history.length === 0 ? 'Generate your first report from the Dashboard.' : 'No reports match your search.'}
          </p>
        </div>
      )}

      {filtered.map((entry, idx) => {
        const isSelected = selectedIdx === idx
        const r = entry.report
        return (
          <div key={idx} className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm overflow-hidden">
            <button onClick={() => setSelectedIdx(isSelected ? null : idx)} className="w-full flex items-center justify-between p-5 hover:bg-[hsl(var(--muted))/0.3] transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
                  <FiFileText className="w-5 h-5 text-[hsl(var(--primary))]" />
                </div>
                <div className="text-left">
                  <p className="font-serif font-semibold text-[hsl(var(--foreground))]">
                    Morning Briefing - {r?.report_date ?? new Date(entry.date).toLocaleDateString()}
                  </p>
                  <p className="text-xs font-sans text-[hsl(var(--muted-foreground))]">{r?.report_time ?? ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <SentimentBadge sentiment={r?.portfolio_overview?.overall_sentiment} />
                <div className="hidden sm:flex items-center gap-2 text-xs font-sans">
                  <span className="text-green-600">{r?.portfolio_overview?.top_gainer ?? ''} {r?.portfolio_overview?.top_gainer_change ?? ''}</span>
                  <span className="text-[hsl(var(--muted-foreground))]">/</span>
                  <span className="text-red-600">{r?.portfolio_overview?.top_loser ?? ''} {r?.portfolio_overview?.top_loser_change ?? ''}</span>
                </div>
                {isSelected ? <FiChevronUp className="w-5 h-5 text-[hsl(var(--muted-foreground))]" /> : <FiChevronDown className="w-5 h-5 text-[hsl(var(--muted-foreground))]" />}
              </div>
            </button>
            {isSelected && (
              <div className="px-5 pb-5 border-t border-[hsl(var(--border))/0.2]">
                <div className="pt-4">
                  <ReportDisplay report={r} settings={settings} />
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ============================================================================
// Settings Screen
// ============================================================================

function SettingsScreen({
  settings,
  setSettings,
  onSave,
  saveMsg,
}: {
  settings: AppSettings
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>
  onSave: () => void
  saveMsg: string
}) {
  const [tickerInput, setTickerInput] = useState('')
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [toggleLoading, setToggleLoading] = useState(false)
  const [scheduleMsg, setScheduleMsg] = useState('')

  const loadScheduleData = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleError('')
    try {
      const res = await getSchedule(SCHEDULE_ID)
      if (res.success && res.schedule) {
        setSchedule(res.schedule)
      } else {
        setScheduleError(res.error ?? 'Failed to load schedule')
      }
    } catch {
      setScheduleError('Failed to load schedule')
    }
    setScheduleLoading(false)
  }, [])

  const loadLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const res = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (res.success) {
        setLogs(Array.isArray(res.executions) ? res.executions : [])
      }
    } catch {
      // silently fail
    }
    setLogsLoading(false)
  }, [])

  useEffect(() => {
    loadScheduleData()
    loadLogs()
  }, [loadScheduleData, loadLogs])

  const handleToggleSchedule = async () => {
    if (!schedule) return
    setToggleLoading(true)
    setScheduleMsg('')
    if (schedule.is_active) {
      const res = await pauseSchedule(SCHEDULE_ID)
      if (res.success) {
        setScheduleMsg('Schedule paused successfully')
      } else {
        setScheduleMsg(res.error ?? 'Failed to pause schedule')
      }
    } else {
      const res = await resumeSchedule(SCHEDULE_ID)
      if (res.success) {
        setScheduleMsg('Schedule resumed successfully')
      } else {
        setScheduleMsg(res.error ?? 'Failed to resume schedule')
      }
    }
    // Always refresh schedule list to sync UI state
    const refreshRes = await listSchedules()
    if (refreshRes.success) {
      const found = refreshRes.schedules.find(s => s.id === SCHEDULE_ID)
      if (found) setSchedule(found)
    } else {
      await loadScheduleData()
    }
    setToggleLoading(false)
  }

  const handleTriggerNow = async () => {
    setToggleLoading(true)
    setScheduleMsg('')
    const res = await triggerScheduleNow(SCHEDULE_ID)
    if (res.success) {
      setScheduleMsg('Schedule triggered successfully! Report will be generated shortly.')
    } else {
      setScheduleMsg(res.error ?? 'Failed to trigger schedule')
    }
    setToggleLoading(false)
    setTimeout(() => loadLogs(), 5000)
  }

  const addTicker = () => {
    const t = tickerInput.trim().toUpperCase()
    if (t && !settings.tickers.includes(t)) {
      setSettings(prev => ({ ...prev, tickers: [...prev.tickers, t] }))
    }
    setTickerInput('')
  }

  const removeTicker = (ticker: string) => {
    setSettings(prev => ({ ...prev, tickers: prev.tickers.filter(t => t !== ticker) }))
  }

  return (
    <div className="space-y-6">
      {/* Portfolio Configuration */}
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiBarChart2 className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold">Portfolio Configuration</h3>
        </div>
        <p className="text-sm font-sans text-[hsl(var(--muted-foreground))] mb-4">Add the stock tickers you want to monitor in your daily briefing.</p>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={tickerInput}
            onChange={(e) => setTickerInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addTicker() }}
            placeholder="e.g. AAPL, MSFT..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-[hsl(var(--border))/0.3] bg-[hsl(var(--background))] text-sm font-sans focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))/0.3]"
          />
          <button onClick={addTicker} className="px-4 py-2.5 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-sans font-medium hover:opacity-90 transition-opacity flex items-center gap-2">
            <FiPlus className="w-4 h-4" /> Add
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {settings.tickers.map(ticker => (
            <span key={ticker} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[hsl(var(--primary))/0.1] text-[hsl(var(--primary))] text-sm font-sans font-medium border border-[hsl(var(--primary))/0.2]">
              {ticker}
              <button onClick={() => removeTicker(ticker)} className="hover:text-red-600 transition-colors">
                <FiX className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          {settings.tickers.length === 0 && <p className="text-sm font-sans text-[hsl(var(--muted-foreground))] italic">No tickers configured yet.</p>}
        </div>
      </div>

      {/* Email Delivery */}
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--accent))/0.15] flex items-center justify-center">
            <FiMail className="w-4 h-4 text-[hsl(var(--accent))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold">Email Delivery</h3>
        </div>
        <p className="text-sm font-sans text-[hsl(var(--muted-foreground))] mb-4">Set the email address where reports will be delivered.</p>
        <input
          type="email"
          value={settings.email}
          onChange={(e) => setSettings(prev => ({ ...prev, email: e.target.value }))}
          placeholder="your@email.com"
          className="w-full max-w-md px-4 py-2.5 rounded-lg border border-[hsl(var(--border))/0.3] bg-[hsl(var(--background))] text-sm font-sans focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))/0.3]"
        />
      </div>

      {/* Schedule Management */}
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiClock className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold">Schedule Management</h3>
        </div>

        {scheduleLoading && (
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-[hsl(var(--muted))] rounded w-1/2" />
            <div className="h-4 bg-[hsl(var(--muted))] rounded w-1/3" />
          </div>
        )}

        {scheduleError && <p className="text-sm font-sans text-red-600 mb-3">{scheduleError}</p>}

        {schedule && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
                <p className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-1">Status</p>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${schedule.is_active ? 'bg-green-500' : 'bg-red-400'}`} />
                  <span className="text-sm font-sans font-medium">{schedule.is_active ? 'Active' : 'Paused'}</span>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
                <p className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-1">Schedule</p>
                <p className="text-sm font-sans font-medium">{schedule.cron_expression ? cronToHuman(schedule.cron_expression) : 'N/A'}</p>
                <p className="text-xs font-sans text-[hsl(var(--muted-foreground))]">{schedule.cron_expression ?? ''} ({schedule.timezone ?? 'UTC'})</p>
              </div>
              <div className="p-4 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
                <p className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-1">Next Run</p>
                <p className="text-sm font-sans font-medium">{schedule.next_run_time ? new Date(schedule.next_run_time).toLocaleString() : 'N/A'}</p>
              </div>
              <div className="p-4 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
                <p className="text-xs font-sans font-medium text-[hsl(var(--muted-foreground))] uppercase tracking-wider mb-1">Last Run</p>
                <p className="text-sm font-sans font-medium">{schedule.last_run_at ? new Date(schedule.last_run_at).toLocaleString() : 'Never'}</p>
                {schedule.last_run_success !== null && (
                  <span className={`text-xs font-sans ${schedule.last_run_success ? 'text-green-600' : 'text-red-600'}`}>
                    {schedule.last_run_success ? 'Successful' : 'Failed'}
                  </span>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleToggleSchedule}
                disabled={toggleLoading}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-sans font-medium transition-opacity hover:opacity-90 disabled:opacity-50 ${schedule.is_active ? 'bg-amber-600 text-white' : 'bg-green-600 text-white'}`}
              >
                {toggleLoading ? <FiLoader className="w-4 h-4 animate-spin" /> : schedule.is_active ? <FiPause className="w-4 h-4" /> : <FiPlay className="w-4 h-4" />}
                {schedule.is_active ? 'Pause Schedule' : 'Resume Schedule'}
              </button>
              <button
                onClick={handleTriggerNow}
                disabled={toggleLoading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-sans font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <FiRefreshCw className={`w-4 h-4 ${toggleLoading ? 'animate-spin' : ''}`} />
                Trigger Now
              </button>
            </div>

            {scheduleMsg && (
              <p className={`text-sm font-sans p-3 rounded-lg ${scheduleMsg.includes('success') || scheduleMsg.includes('triggered') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                {scheduleMsg}
              </p>
            )}
          </div>
        )}

        {/* Execution Logs */}
        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-serif font-semibold text-[hsl(var(--foreground))]">Recent Execution Logs</h4>
            <button onClick={loadLogs} disabled={logsLoading} className="text-xs font-sans text-[hsl(var(--primary))] hover:underline flex items-center gap-1">
              <FiRefreshCw className={`w-3 h-3 ${logsLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
          {logsLoading && logs.length === 0 && (
            <div className="animate-pulse space-y-2">
              {[1, 2, 3].map(n => <div key={n} className="h-8 bg-[hsl(var(--muted))] rounded" />)}
            </div>
          )}
          {logs.length === 0 && !logsLoading && (
            <p className="text-sm font-sans text-[hsl(var(--muted-foreground))] italic">No execution logs available.</p>
          )}
          {logs.length > 0 && (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {logs.map((log, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))] text-sm font-sans">
                  {log.success ? (
                    <FiCheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                  ) : (
                    <FiAlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  )}
                  <span className="text-xs text-[hsl(var(--muted-foreground))]">{log.executed_at ? new Date(log.executed_at).toLocaleString() : '--'}</span>
                  <span className={`text-xs font-medium ${log.success ? 'text-green-600' : 'text-red-600'}`}>{log.success ? 'Success' : 'Failed'}</span>
                  {log.error_message && <span className="text-xs text-red-500 truncate">{log.error_message}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Display Preferences */}
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))/0.1] flex items-center justify-center">
            <FiSettings className="w-4 h-4 text-[hsl(var(--primary))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold">Display Preferences</h3>
        </div>
        <div className="space-y-3">
          {[
            { key: 'showTechnicals' as const, label: 'Price & Technical Indicators' },
            { key: 'showNews' as const, label: 'News & Events' },
            { key: 'showAnalyst' as const, label: 'Analyst Ratings' },
            { key: 'showAlerts' as const, label: 'Key Alerts' },
          ].map(pref => (
            <label key={pref.key} className="flex items-center justify-between py-2 cursor-pointer">
              <span className="text-sm font-sans text-[hsl(var(--foreground))]">{pref.label}</span>
              <div
                onClick={() => setSettings(prev => ({ ...prev, [pref.key]: !prev[pref.key] }))}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${settings[pref.key] ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--muted))]'}`}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${settings[pref.key] ? 'translate-x-5.5 left-0.5' : 'left-0.5'}`}
                  style={{ transform: settings[pref.key] ? 'translateX(22px)' : 'translateX(0)' }}
                />
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Save */}
      <div className="flex items-center gap-4">
        <button onClick={onSave} className="px-6 py-2.5 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-sans font-medium hover:opacity-90 transition-opacity flex items-center gap-2">
          <FiCheckCircle className="w-4 h-4" /> Save Settings
        </button>
        {saveMsg && (
          <p className={`text-sm font-sans ${saveMsg.includes('saved') ? 'text-green-600' : 'text-red-600'}`}>{saveMsg}</p>
        )}
      </div>

      {/* Agent Info */}
      <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] shadow-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--accent))/0.15] flex items-center justify-center">
            <FiInfo className="w-4 h-4 text-[hsl(var(--accent))]" />
          </div>
          <h3 className="text-lg font-serif font-semibold">Agent Information</h3>
        </div>
        <div className="space-y-3">
          {AGENTS.map(agent => (
            <div key={agent.id} className="flex items-start gap-3 p-3 rounded-lg border border-[hsl(var(--border))/0.2] bg-[hsl(var(--background))]">
              <div className="w-2 h-2 rounded-full bg-green-500 mt-1.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-sans font-medium text-[hsl(var(--foreground))]">{agent.name}</p>
                <p className="text-xs font-sans text-[hsl(var(--muted-foreground))]">{agent.desc}</p>
                <p className="text-xs font-mono text-[hsl(var(--muted-foreground))] mt-0.5">{agent.id}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Main Page
// ============================================================================

export default function Page() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard')
  const [currentReport, setCurrentReport] = useState<ReportData | null>(null)
  const [reportHistory, setReportHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailStatus, setEmailStatus] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleData, setSampleData] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [currentDate, setCurrentDate] = useState('')

  const [settings, setSettings] = useState<AppSettings>({
    tickers: ['AAPL', 'NVDA', 'MSFT', 'TSLA', 'GOOGL'],
    email: '',
    showTechnicals: true,
    showNews: true,
    showAnalyst: true,
    showAlerts: true,
  })

  // Load from localStorage on mount
  useEffect(() => {
    setCurrentDate(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))

    try {
      const savedSettings = localStorage.getItem('stockpulse_settings')
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings)
        setSettings(prev => ({ ...prev, ...parsed }))
      }
      const savedHistory = localStorage.getItem('stockpulse_history')
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory)
        if (Array.isArray(parsed)) {
          setReportHistory(parsed)
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Save history to localStorage on change
  useEffect(() => {
    if (reportHistory.length > 0) {
      try {
        localStorage.setItem('stockpulse_history', JSON.stringify(reportHistory))
      } catch {
        // storage full
      }
    }
  }, [reportHistory])

  const handleSaveSettings = () => {
    try {
      localStorage.setItem('stockpulse_settings', JSON.stringify(settings))
      setSaveMsg('Settings saved successfully')
      setTimeout(() => setSaveMsg(''), 3000)
    } catch {
      setSaveMsg('Failed to save settings')
    }
  }

  const handleGenerateReport = async () => {
    if (settings.tickers.length === 0) {
      setError('Please add at least one stock ticker in Settings.')
      return
    }
    setLoading(true)
    setError('')
    setEmailStatus('')
    setActiveAgentId(MANAGER_AGENT_ID)

    const tickers = settings.tickers.join(', ')
    const result = await callAIAgent(
      `Analyze the following portfolio stocks: ${tickers}. Provide a comprehensive morning briefing with price movements, technical indicators, news, and analyst ratings for each stock.`,
      MANAGER_AGENT_ID
    )

    if (result.success && result?.response?.status === 'success') {
      const report = result.response.result as unknown as ReportData
      setCurrentReport(report)
      setReportHistory(prev => [{ date: new Date().toISOString(), report }, ...prev])
    } else {
      setError(result?.error ?? result?.response?.message ?? 'Failed to generate report. Please try again.')
    }
    setActiveAgentId(null)
    setLoading(false)
  }

  const handleSendEmail = async () => {
    if (!currentReport) {
      setEmailStatus('No report to send. Generate a report first.')
      return
    }
    if (!settings.email) {
      setEmailStatus('Please configure your email in Settings.')
      return
    }
    setSendingEmail(true)
    setEmailStatus('')
    setActiveAgentId(EMAIL_AGENT_ID)

    const reportDateStr = currentReport?.report_date ?? new Date().toLocaleDateString()
    const result = await callAIAgent(
      `Send the following stock analysis report to ${settings.email}. Format it as a professional HTML email with subject "StockPulse Morning Briefing - ${reportDateStr}". Report content: ${JSON.stringify(currentReport)}`,
      EMAIL_AGENT_ID
    )

    if (result.success) {
      const emailResult = result?.response?.result
      setEmailStatus(`Email sent successfully to ${emailResult?.recipient ?? settings.email}!`)
    } else {
      setEmailStatus(result?.error ?? 'Failed to send email. Please try again.')
    }
    setActiveAgentId(null)
    setSendingEmail(false)
  }

  // Determine the display report (sample data or real)
  const displayReport = sampleData ? SAMPLE_REPORT : currentReport

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: FiHome },
    { id: 'history' as const, label: 'Report History', icon: FiCalendar },
    { id: 'settings' as const, label: 'Settings', icon: FiSettings },
  ]

  return (
    <div className="flex min-h-screen bg-[hsl(var(--background))]">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} flex-shrink-0 bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] flex flex-col transition-all duration-300 fixed h-screen z-30`}>
        {/* Logo area */}
        <div className="p-5 border-b border-[hsl(var(--sidebar-border))]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center flex-shrink-0">
              <FiActivity className="w-5 h-5 text-[hsl(var(--primary-foreground))]" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="text-xl font-serif font-bold text-[hsl(var(--sidebar-foreground))] tracking-tight">StockPulse</h1>
                <p className="text-[10px] font-sans text-[hsl(var(--muted-foreground))] uppercase tracking-widest">Morning Briefings</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-sans font-medium transition-colors ${isActive ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-primary))] border-r-2 border-[hsl(var(--sidebar-primary))]' : 'text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))/0.5]'}`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* Sidebar toggle */}
        <div className="p-4 border-t border-[hsl(var(--sidebar-border))]">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full flex items-center justify-center py-2 rounded-lg hover:bg-[hsl(var(--sidebar-accent))] transition-colors text-[hsl(var(--muted-foreground))]"
          >
            {sidebarOpen ? <FiChevronDown className="w-4 h-4 rotate-90" /> : <FiChevronUp className="w-4 h-4 rotate-90" />}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className={`flex-1 ${sidebarOpen ? 'ml-64' : 'ml-16'} transition-all duration-300`}>
        {/* Top header */}
        <header className="sticky top-0 z-20 bg-[hsl(var(--background))/0.95] backdrop-blur border-b border-[hsl(var(--border))/0.3] px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-serif font-bold text-[hsl(var(--foreground))]">
                {activeTab === 'dashboard' ? 'Dashboard' : activeTab === 'history' ? 'Report History' : 'Settings'}
              </h2>
              <p className="text-sm font-sans text-[hsl(var(--muted-foreground))]">{currentDate}</p>
            </div>
            <div className="flex items-center gap-4">
              {/* Active agent indicator */}
              {activeAgentId && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[hsl(var(--accent))/0.15] border border-[hsl(var(--accent))/0.3]">
                  <FiLoader className="w-3.5 h-3.5 text-[hsl(var(--accent))] animate-spin" />
                  <span className="text-xs font-sans font-medium text-[hsl(var(--accent))]">
                    {AGENTS.find(a => a.id === activeAgentId)?.name ?? 'Agent'} working...
                  </span>
                </div>
              )}

              {/* Sample data toggle */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-sans text-[hsl(var(--muted-foreground))]">Sample Data</span>
                <div
                  onClick={() => setSampleData(!sampleData)}
                  className={`relative w-11 h-6 rounded-full cursor-pointer transition-colors ${sampleData ? 'bg-[hsl(var(--primary))]' : 'bg-[hsl(var(--muted))]'}`}
                >
                  <div
                    className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                    style={{ transform: sampleData ? 'translateX(22px)' : 'translateX(0)' }}
                  />
                </div>
              </div>

              {/* Portfolio badge */}
              {settings.tickers.length > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[hsl(var(--primary))/0.1] text-[hsl(var(--primary))] text-xs font-sans font-medium border border-[hsl(var(--primary))/0.2]">
                  <FiTarget className="w-3 h-3" /> {settings.tickers.length} stocks
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Content area */}
        <div className="p-6 max-w-7xl">
          {/* ==================== DASHBOARD ==================== */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleGenerateReport}
                  disabled={loading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-sans font-semibold hover:opacity-90 transition-opacity disabled:opacity-50 shadow-sm"
                >
                  {loading ? <FiRefreshCw className="w-4 h-4 animate-spin" /> : <FiBarChart2 className="w-4 h-4" />}
                  {loading ? 'Generating Report...' : 'Generate Report Now'}
                </button>

                {displayReport && (
                  <button
                    onClick={handleSendEmail}
                    disabled={sendingEmail || !settings.email}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] text-sm font-sans font-medium hover:opacity-90 transition-opacity disabled:opacity-50 shadow-sm border border-[hsl(var(--border))/0.3]"
                  >
                    {sendingEmail ? <FiRefreshCw className="w-4 h-4 animate-spin" /> : <FiSend className="w-4 h-4" />}
                    {sendingEmail ? 'Sending...' : 'Send to Email'}
                  </button>
                )}

                {displayReport && (
                  <div className="ml-auto text-xs font-sans text-[hsl(var(--muted-foreground))] flex items-center gap-2">
                    <FiClock className="w-3.5 h-3.5" />
                    {displayReport?.report_date ?? ''} {displayReport?.report_time ?? ''}
                  </div>
                )}
              </div>

              {/* Status messages */}
              {error && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-sans">
                  <FiAlertTriangle className="w-5 h-5 flex-shrink-0" />
                  {error}
                </div>
              )}
              {emailStatus && (
                <div className={`flex items-center gap-3 p-4 rounded-lg text-sm font-sans ${emailStatus.includes('success') ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                  {emailStatus.includes('success') ? <FiCheckCircle className="w-5 h-5 flex-shrink-0" /> : <FiAlertTriangle className="w-5 h-5 flex-shrink-0" />}
                  {emailStatus}
                </div>
              )}

              {/* Loading skeleton */}
              {loading && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(n => (
                      <div key={n} className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-5 shadow-sm animate-pulse">
                        <div className="h-4 bg-[hsl(var(--muted))] rounded w-1/2 mb-3" />
                        <div className="h-8 bg-[hsl(var(--muted))] rounded w-1/3" />
                      </div>
                    ))}
                  </div>
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              )}

              {/* Report display */}
              {!loading && displayReport && (
                <ReportDisplay report={displayReport} settings={settings} />
              )}

              {/* Empty state */}
              {!loading && !displayReport && (
                <div className="bg-[hsl(var(--card))] rounded-lg border border-[hsl(var(--border))/0.3] p-16 text-center shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-[hsl(var(--primary))/0.1] flex items-center justify-center mx-auto mb-6">
                    <FiBarChart2 className="w-8 h-8 text-[hsl(var(--primary))] opacity-60" />
                  </div>
                  <h3 className="text-2xl font-serif font-bold text-[hsl(var(--foreground))] mb-3">Welcome to StockPulse</h3>
                  <p className="text-sm font-sans text-[hsl(var(--muted-foreground))] max-w-md mx-auto mb-6 leading-relaxed">
                    Configure your portfolio in Settings and generate your first morning briefing.
                    Get comprehensive analysis with price movements, technical indicators, news, and analyst ratings.
                  </p>
                  <div className="flex justify-center gap-3">
                    <button
                      onClick={handleGenerateReport}
                      disabled={loading}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))] text-sm font-sans font-semibold hover:opacity-90 transition-opacity"
                    >
                      <FiBarChart2 className="w-4 h-4" /> Generate Report
                    </button>
                    <button
                      onClick={() => setActiveTab('settings')}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))] text-sm font-sans font-medium hover:opacity-90 transition-opacity border border-[hsl(var(--border))/0.3]"
                    >
                      <FiSettings className="w-4 h-4" /> Configure Portfolio
                    </button>
                  </div>
                  <p className="text-xs font-sans text-[hsl(var(--muted-foreground))] mt-4">
                    Or toggle &quot;Sample Data&quot; above to preview the interface with example data.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ==================== HISTORY ==================== */}
          {activeTab === 'history' && (
            <HistoryScreen history={sampleData && reportHistory.length === 0 ? [{ date: new Date().toISOString(), report: SAMPLE_REPORT }] : reportHistory} settings={settings} />
          )}

          {/* ==================== SETTINGS ==================== */}
          {activeTab === 'settings' && (
            <SettingsScreen settings={settings} setSettings={setSettings} onSave={handleSaveSettings} saveMsg={saveMsg} />
          )}
        </div>
      </main>
    </div>
  )
}
