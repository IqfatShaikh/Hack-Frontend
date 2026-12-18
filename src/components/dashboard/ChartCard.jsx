'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '../../lib/cn.js';
import { Badge } from '../ui/Badge.jsx';
import { Card } from '../ui/Card.jsx';
import { LoadingSkeleton } from '../ui/LoadingSkeleton.jsx';

export function ChartCard({
  title,
  subtitle,
  badgeText,
  chartType = 'area',
  data = [],
  xKey,
  xAxisKey,
  dataKey = 'value',
  secondaryDataKey,
  height = 240,
  loading = false,
  emptyMessage = 'No telemetry data available for the selected range.',
  variant,
  children,
  className = '',
}) {
  const resolvedXKey = xKey || xAxisKey || 'label';
  const isDarkPanel = variant === 'navy' || (variant !== 'default' && chartType === 'line');

  if (loading) {
    return <LoadingSkeleton variant="chart" className={className} />;
  }

  const renderChart = () => {
    if (children) {
      return children;
    }

    if (!data || data.length === 0) {
      return (
        <div
          className={cn(
            'flex h-full items-center justify-center rounded-2xl border border-dashed px-4 text-center text-xs',
            isDarkPanel
              ? 'border-white/20 bg-white/5 text-[#DCEAF7]'
              : 'border-[#B7C8E1] bg-[#F4F8FC] text-[#38485D]'
          )}
        >
          {emptyMessage}
        </div>
      );
    }

    const commonAxisProps = {
      tick: { fill: isDarkPanel ? '#B7D0EB' : '#38485D', fontSize: 11 },
      axisLine: false,
      tickLine: false,
    };

    const tooltipProps = isDarkPanel
      ? {
          contentStyle: {
            backgroundColor: '#071526',
            borderColor: '#1E467A',
            borderRadius: '12px',
            color: '#FFFFFF',
            fontSize: '12px',
          },
        }
      : {
          contentStyle: {
            backgroundColor: '#FFFFFF',
            borderColor: '#DCEAF7',
            borderRadius: '12px',
            fontSize: '12px',
          },
        };

    if (chartType === 'bar') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={isDarkPanel ? 'rgba(255,255,255,0.1)' : '#E6EFF9'}
              vertical={false}
            />
            <XAxis dataKey={resolvedXKey} {...commonAxisProps} />
            <YAxis {...commonAxisProps} />
            <Tooltip {...tooltipProps} />
            <Bar dataKey={dataKey} fill={isDarkPanel ? '#F59E0B' : '#0B2545'} radius={[8, 8, 0, 0]} />
            {secondaryDataKey && (
              <Bar dataKey={secondaryDataKey} fill="#5B9BD5" radius={[8, 8, 0, 0]} />
            )}
          </BarChart>
        </ResponsiveContainer>
      );
    }

    if (chartType === 'line') {
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={isDarkPanel ? 'rgba(255,255,255,0.1)' : '#E6EFF9'}
              vertical={false}
            />
            <XAxis dataKey={resolvedXKey} {...commonAxisProps} />
            <YAxis {...commonAxisProps} />
            <Tooltip {...tooltipProps} />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={isDarkPanel ? '#F59E0B' : '#0B2545'}
              strokeWidth={3}
              dot={{ r: 3.5, fill: isDarkPanel ? '#FBBF24' : '#134074' }}
            />
            {secondaryDataKey && (
              <Line
                type="monotone"
                dataKey={secondaryDataKey}
                stroke="#5B9BD5"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#5B9BD5' }}
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      );
    }

    return (
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="aquanexBentoAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={isDarkPanel ? '#F59E0B' : '#5B9BD5'} stopOpacity={0.35} />
              <stop offset="95%" stopColor={isDarkPanel ? '#0B2545' : '#DCEAF7'} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke={isDarkPanel ? 'rgba(255,255,255,0.1)' : '#E6EFF9'}
            vertical={false}
          />
          <XAxis dataKey={resolvedXKey} {...commonAxisProps} />
          <YAxis {...commonAxisProps} />
          <Tooltip {...tooltipProps} />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={isDarkPanel ? '#F59E0B' : '#134074'}
            strokeWidth={2.5}
            fill="url(#aquanexBentoAreaFill)"
          />
          {secondaryDataKey && (
            <Area
              type="monotone"
              dataKey={secondaryDataKey}
              stroke="#0D9488"
              strokeWidth={2}
              fillOpacity={0.18}
              fill="#0D9488"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    );
  };

  return (
    <Card
      variant={isDarkPanel ? 'navy' : 'default'}
      className={cn('flex flex-col p-5', className)}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3
            className={cn(
              'font-display text-base font-semibold',
              isDarkPanel ? 'text-white' : 'text-[#0B2545]'
            )}
          >
            {title}
          </h3>
          {subtitle && (
            <p className={cn('mt-0.5 text-xs', isDarkPanel ? 'text-[#DCEAF7]/80' : 'text-[#38485D]')}>
              {subtitle}
            </p>
          )}
        </div>
        {badgeText && (
          <Badge variant={isDarkPanel ? 'accent' : 'mint'}>{badgeText}</Badge>
        )}
      </div>

      <div style={{ height }} className="w-full min-w-0">
        {renderChart()}
      </div>
    </Card>
  );
}
