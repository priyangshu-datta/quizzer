'use client';

import React, { useState, useEffect } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceArea,
} from 'recharts';
import { Button, Card } from '@/components/ui';

interface SessionData {
    id: string;
    date: string;
    timestamp: number;
    accuracy: number;
    mode: string;
}

interface PerformanceTrendGraphProps {
    data: SessionData[];
}

export function PerformanceTrendGraph({ data }: PerformanceTrendGraphProps) {
    // Transform data to ensure accuracy is 0-100
    const chartData = data.map(s => ({
        ...s,
        accuracy: s.accuracy * 100
    }));

    const [left, setLeft] = useState<string | number>('dataMin');
    const [right, setRight] = useState<string | number>('dataMax');
    const [refAreaLeft, setRefAreaLeft] = useState<string | number>('');
    const [refAreaRight, setRefAreaRight] = useState<string | number>('');
    const [top, setTop] = useState<string | number>('dataMax+5');
    const [bottom, setBottom] = useState<string | number>('dataMin-5');
    const [animation, setAnimation] = useState(true);

    const zoom = () => {
        let l = refAreaLeft;
        let r = refAreaRight;

        if (l === r || r === '') {
            setRefAreaLeft('');
            setRefAreaRight('');
            return;
        }

        // Ensure left is smaller than right
        if (l > r) [l, r] = [r, l];

        // Find data points in range to set Y axis
        const domainData = chartData.filter(
            (d) => d.timestamp >= (l as number) && d.timestamp <= (r as number)
        );

        if (domainData.length > 0) {
            const accuracyValues = domainData.map((d) => d.accuracy);
            const minAccuracy = Math.min(...accuracyValues);
            const maxAccuracy = Math.max(...accuracyValues);

            setBottom(Math.max(0, Math.floor(minAccuracy - 5)));
            setTop(Math.min(100, Math.ceil(maxAccuracy + 5)));
        }

        setRefAreaLeft('');
        setRefAreaRight('');
        setLeft(l);
        setRight(r);
        setAnimation(false);
    };

    const zoomOut = () => {
        setLeft('dataMin');
        setRight('dataMax');
        setTop('dataMax+5');
        setBottom('dataMin-5');
        setAnimation(true);
    };

    const formatXAxis = (tickItem: number) => {
        const date = new Date(tickItem);
        // Calculate current range duration
        const currentLeft = typeof left === 'number' ? left : Math.min(...chartData.map(d => d.timestamp));
        const currentRight = typeof right === 'number' ? right : Math.max(...chartData.map(d => d.timestamp));
        const range = currentRight - currentLeft;

        // If range is less than 24 hours, show time
        if (range < 86400000) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
        // If range is less than 7 days, show Day + Time
        if (range < 7 * 86400000) {
            return date.toLocaleDateString([], { weekday: 'short', hour: '2-digit' });
        }
        // Otherwise show Date
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    return (
        <Card className="lg:col-span-2 select-none">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold gradient-text">
                    Performance Trend
                </h2>
                <Button
                    onClick={zoomOut}
                    variant="outline"
                    className="text-xs h-8"
                    disabled={left === 'dataMin'}
                >
                    Reset Zoom
                </Button>
            </div>

            <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={chartData}
                        onMouseDown={(e: any) => e && setRefAreaLeft(e.activeLabel)}
                        onMouseMove={(e: any) => refAreaLeft && e && setRefAreaRight(e.activeLabel)}
                        onMouseUp={zoom}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                        <XAxis
                            dataKey="timestamp"
                            domain={[left, right]}
                            type="number"
                            tickFormatter={formatXAxis}
                            stroke="#94a3b8"
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                            allowDataOverflow
                        />
                        <YAxis
                            domain={[bottom, top]}
                            type="number"
                            unit="%"
                            stroke="#94a3b8"
                            tick={{ fill: '#94a3b8', fontSize: 12 }}
                            allowDataOverflow
                        />
                        <Tooltip
                            contentStyle={{
                                backgroundColor: '#0f172a',
                                borderColor: '#1e293b',
                                color: '#f8fafc',
                            }}
                            labelFormatter={(label: any) => new Date(label).toLocaleString()}
                            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Accuracy']}
                        />
                        <Line
                            type="monotone"
                            dataKey="accuracy"
                            stroke="#0ea5e9"
                            strokeWidth={2}
                            dot={{ fill: '#0ea5e9', r: 4 }}
                            activeDot={{ r: 6 }}
                            animationDuration={300}
                            isAnimationActive={animation}
                        />
                        {refAreaLeft && refAreaRight ? (
                            <ReferenceArea
                                x1={refAreaLeft}
                                x2={refAreaRight}
                                strokeOpacity={0.3}
                                fill="#0ea5e9"
                                fillOpacity={0.3}
                            />
                        ) : null}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <p className="text-xs text-slate-500 text-center mt-2">
                Click and drag across the chart to zoom in.
            </p>
        </Card>
    );
}
