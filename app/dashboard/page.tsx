'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import { ResponsiveBar } from '@nivo/bar';
import { PerformanceTrendGraph } from '@/components/PerformanceTrendGraph';
import { getAllSessions } from '@/lib/idb';
import { isSessionComplete } from '@/lib/session-engine';
import type { DashboardData, IDBSession, SessionState } from '@/lib/types';

export default function DashboardPage() {
    const router = useRouter();
    const [data, setData] = useState<DashboardData | null>(null);
    const [activeSessions, setActiveSessions] = useState<IDBSession[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            try {
                // Fetch dashboard stats
                const response = await fetch('/api/dashboard');
                if (response.ok) {
                    const dashboardData = await response.json();
                    setData(dashboardData);
                }

                // Fetch active sessions from local storage
                const sessions = await getAllSessions();
                const active = sessions
                    .filter(s => {
                        // Convert IDB session to SessionState for checking completion
                        const state: SessionState = {
                            id: s.id,
                            mode: s.mode,
                            scope: s.scope,
                            questions: s.questions,
                            currentQuestionIndex: s.responses.length,
                            responses: s.responses,
                            startedAt: new Date(s.startedAt),
                        };
                        return !s.endedAt && !isSessionComplete(state);
                    })
                    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

                setActiveSessions(active);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Active Sessions */}
            {activeSessions.length > 0 && (
                <Card>
                    <h2 className="text-xl font-bold mb-4 gradient-text">Active Sessions</h2>
                    <div className="space-y-3">
                        {activeSessions.map((session) => (
                            <div
                                key={session.id}
                                className="p-4 bg-slate-800/50 rounded-lg border border-slate-700 flex justify-between items-center"
                            >
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${session.mode === 'exam'
                                            ? 'bg-purple-500/20 text-purple-300'
                                            : 'bg-blue-500/20 text-blue-300'
                                            }`}>
                                            {session.mode.toUpperCase()}
                                        </span>
                                        <span className="text-slate-400 text-sm">
                                            {new Date(session.startedAt).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-slate-200">
                                        {session.responses.length} / {session.questions.length} Questions Completed
                                    </p>
                                </div>
                                <Button
                                    onClick={() => router.push(`/practice/session?id=${session.id}`)}
                                    variant="primary"
                                    className="text-sm"
                                >
                                    Resume
                                </Button>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            {/* Summary Cards */}
            {!data ? (
                <Card>
                    <div className="text-center text-slate-400 py-12">
                        <p className="text-xl mb-4">No statistics available yet</p>
                        <p>Complete a session to see your analytics!</p>
                    </div>
                </Card>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card>
                            <div className="space-y-2">
                                <p className="text-slate-400 text-sm">Total Sessions</p>
                                <p className="text-3xl font-bold text-primary-400">
                                    {data.totalSessions}
                                </p>
                            </div>
                        </Card>
                        <Card>
                            <div className="space-y-2">
                                <p className="text-slate-400 text-sm">Overall Accuracy</p>
                                <p className="text-3xl font-bold text-accent-400">
                                    {(data.overallAccuracy * 100).toFixed(1)}%
                                </p>
                            </div>
                        </Card>
                        <Card>
                            <div className="space-y-2">
                                <p className="text-slate-400 text-sm">Avg Response Time</p>
                                <p className="text-3xl font-bold text-primary-400">
                                    {(data.avgResponseTime || 0).toFixed(1)}s
                                </p>
                            </div>
                        </Card>
                    </div>

                    {/* Topic Performance Bar Chart */}
                    {data.topicStats.length > 0 && (
                        <Card>
                            <h2 className="text-xl font-bold mb-4 gradient-text">
                                Topic Performance
                            </h2>
                            <div className="h-[400px]">
                                <ResponsiveBar
                                    data={data.topicStats.map((stat) => ({
                                        topic: `${stat.topic}`,
                                        accuracy: stat.accuracy * 100,
                                        color: stat.accuracy >= 0.75 ? '#0ea5e9' : '#f97316',
                                    }))}
                                    keys={['accuracy']}
                                    indexBy="topic"
                                    margin={{ top: 20, right: 20, bottom: 60, left: 60 }}
                                    padding={0.3}
                                    valueScale={{ type: 'linear' }}
                                    colors={({ data }) => data.color}
                                    axisBottom={{
                                        tickSize: 5,
                                        tickPadding: 5,
                                        tickRotation: -45,
                                    }}
                                    axisLeft={{
                                        tickSize: 5,
                                        tickPadding: 5,
                                        tickRotation: 0,
                                        format: (value) => `${value}%`,
                                    }}
                                    labelSkipWidth={12}
                                    labelSkipHeight={12}
                                    labelTextColor={{ from: 'color', modifiers: [['darker', 2]] }}
                                    theme={{
                                        background: 'transparent',
                                        axis: {
                                            ticks: {
                                                text: { fill: '#cbd5e1' },
                                            },
                                        },
                                        grid: {
                                            line: {
                                                stroke: '#334155',
                                                strokeWidth: 1,
                                            },
                                        },
                                    }}
                                />
                            </div>
                        </Card>
                    )}

                    {/* Performance Trend Line Chart */}
                    {data && data.recentSessions.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <PerformanceTrendGraph data={data.recentSessions} />

                            {/* Recent History List */}
                            <Card>
                                <h2 className="text-xl font-bold mb-4 gradient-text">
                                    Recent History
                                </h2>
                                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {data.recentSessions.map((session) => (
                                        <div
                                            key={session.id}
                                            onClick={() => router.push(`/history/${session.id}`)}
                                            className="p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-primary-500/50 cursor-pointer transition-colors group"
                                        >
                                            <div className="flex justify-between items-center mb-1">
                                                <span className="text-sm text-slate-300 font-medium">
                                                    {session.date}
                                                </span>
                                                <span className={`text-sm font-bold ${session.accuracy >= 0.75 ? 'text-green-400' : session.accuracy >= 0.5 ? 'text-amber-400' : 'text-red-400'
                                                    }`}>
                                                    {(session.accuracy * 100).toFixed(0)}%
                                                </span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className={`text-xs px-1.5 py-0.5 rounded ${session.mode === 'exam'
                                                    ? 'bg-purple-500/20 text-purple-300'
                                                    : 'bg-blue-500/20 text-blue-300'
                                                    }`}>
                                                    {session.mode.toUpperCase()}
                                                </span>
                                                <span className="text-xs text-primary-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    View Details →
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        </div>
                    )}

                    {/* Weaknesses Highlight */}
                    {data.weaknesses.length > 0 && (
                        <Card>
                            <h2 className="text-xl font-bold mb-4 gradient-text">
                                Areas to Improve
                            </h2>
                            <div className="space-y-3">
                                {data.weaknesses.map((topic, index) => (
                                    <div
                                        key={`${topic.subject}-${topic.topic}`}
                                        className="p-4 bg-slate-800/50 rounded-lg border border-slate-700"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="font-semibold text-amber-400">
                                                    {index + 1}. {topic.subject} - {topic.topic}
                                                </p>
                                                <p className="text-sm text-slate-400 mt-1">
                                                    {topic.strength}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-slate-300">
                                                    Accuracy: {(topic.accuracy * 100).toFixed(1)}%
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {topic.attempted} attempts
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
}
