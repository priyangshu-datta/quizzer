'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import { getAllSubjects, getTopicsForSubject, createSession } from '@/lib/session-engine';
import { saveSession } from '@/lib/idb';
import type { SessionMode, SessionScope } from '@/lib/types';

export default function PracticeSetupPage() {
    const router = useRouter();
    const [mode, setMode] = useState<SessionMode>('practice');
    const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
    const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);
    const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
    const [selectedLevels, setSelectedLevels] = useState<number[]>([]); // Default to no levels selected
    const [allSubjects] = useState(getAllSubjects());

    const handleSubjectToggle = (subject: string) => {
        setSelectedSubjects((prev) =>
            prev.includes(subject)
                ? prev.filter((s) => s !== subject)
                : [...prev, subject]
        );
    };

    const handleTopicToggle = (topic: string) => {
        setSelectedTopics((prev) =>
            prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
        );
    };

    const handleExpandSubject = (subject: string) => {
        setExpandedSubjects((prev) =>
            prev.includes(subject)
                ? prev.filter((s) => s !== subject)
                : [...prev, subject]
        );
    };

    const handleSelectAll = () => {
        setSelectedSubjects(allSubjects);
        setSelectedTopics([]);
    };

    const handleSelectNone = () => {
        setSelectedSubjects([]);
        setSelectedTopics([]);
    };

    const handleStartSession = async () => {
        const scope: SessionScope = {
            subjects: selectedSubjects,
            topics: selectedTopics,
            levels: selectedLevels,
        };

        const session = createSession(mode, scope);

        // Save to IndexedDB
        await saveSession({
            id: session.id,
            mode: session.mode,
            scope: session.scope,
            questions: session.questions,
            responses: [],
            startedAt: session.startedAt.toISOString(),
            synced: false,
        });

        // Navigate to session page
        router.push(`/practice/session?id=${session.id}`);
    };

    const isValid = (selectedSubjects.length > 0 || selectedTopics.length > 0) && selectedLevels.length > 0;

    return (
        <div className="max-w-4xl mx-auto">
            <Card className="space-y-6">
                <h1 className="text-3xl font-bold gradient-text">Start a Session</h1>

                {/* Mode Selection */}
                <div className="space-y-3">
                    <label className="block text-sm font-medium text-slate-300">
                        Select Mode
                    </label>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setMode('practice')}
                            className={`flex-1 p-4 rounded-lg border-2 transition-all ${mode === 'practice'
                                ? 'border-primary-500 bg-primary-500/10'
                                : 'border-slate-600 hover:border-slate-500'
                                }`}
                        >
                            <div className="font-semibold text-lg">Practice Mode</div>
                            <div className="text-sm text-slate-400 mt-1">
                                Immediate feedback after each question
                            </div>
                        </button>
                        <button
                            onClick={() => setMode('exam')}
                            className={`flex-1 p-4 rounded-lg border-2 transition-all ${mode === 'exam'
                                ? 'border-accent-500 bg-accent-500/10'
                                : 'border-slate-600 hover:border-slate-500'
                                }`}
                        >
                            <div className="font-semibold text-lg">Exam Mode</div>
                            <div className="text-sm text-slate-400 mt-1">
                                No feedback until session ends
                            </div>
                        </button>
                    </div>
                </div>

                {/* Difficulty Selection */}
                <div className="space-y-3">
                    <label className="block text-sm font-medium text-slate-300">
                        Select Difficulty Levels
                    </label>
                    <div className="flex gap-3">
                        {[1, 2, 3].map((level) => (
                            <button
                                key={level}
                                onClick={() => {
                                    setSelectedLevels(prev =>
                                        prev.includes(level)
                                            ? prev.filter(l => l !== level)
                                            : [...prev, level]
                                    );
                                }}
                                className={`flex-1 p-3 rounded-lg border-2 transition-all ${selectedLevels.includes(level)
                                    ? 'border-primary-500 bg-primary-500/10'
                                    : 'border-slate-600 hover:border-slate-500'
                                    }`}
                            >
                                <div className="font-semibold">Level {level}</div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Subject Selection */}
                <div className="space-y-3">
                    <div className="flex justify-between items-center">
                        <label className="block text-sm font-medium text-slate-300">
                            Select Subjects & Topics
                        </label>
                        <div className="flex gap-2">
                            <button
                                onClick={handleSelectAll}
                                className="text-xs text-primary-400 hover:text-primary-300"
                            >
                                Select All
                            </button>
                            <span className="text-slate-600">|</span>
                            <button
                                onClick={handleSelectNone}
                                className="text-xs text-primary-400 hover:text-primary-300"
                            >
                                Select None
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {allSubjects.map((subject) => {
                            const topics = getTopicsForSubject(subject);
                            const isExpanded = expandedSubjects.includes(subject);
                            const isSelected = selectedSubjects.includes(subject);

                            return (
                                <div
                                    key={subject}
                                    className="bg-slate-800/50 rounded-lg border border-slate-700"
                                >
                                    <div className="flex items-center p-3 gap-3">
                                        <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => handleSubjectToggle(subject)}
                                            className="w-5 h-5 rounded bg-slate-700 border-slate-600 text-primary-500 focus:ring-primary-500"
                                        />
                                        <span className="flex-1 font-medium">{subject}</span>
                                        <button
                                            onClick={() => handleExpandSubject(subject)}
                                            className="text-slate-400 hover:text-slate-300"
                                        >
                                            {isExpanded ? '▼' : '▶'}
                                        </button>
                                    </div>

                                    {isExpanded && (
                                        <div className="px-10 pb-3 space-y-2">
                                            {topics.map((topic) => (
                                                <div key={topic} className="flex items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedTopics.includes(topic)}
                                                        onChange={() => handleTopicToggle(topic)}
                                                        className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-accent-500 focus:ring-accent-500"
                                                    />
                                                    <span className="text-sm text-slate-300">{topic}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Start Button */}
                <Button
                    onClick={handleStartSession}
                    disabled={!isValid}
                    className="w-full"
                    variant="primary"
                >
                    Start Session
                </Button>
            </Card>
        </div>
    );
}
