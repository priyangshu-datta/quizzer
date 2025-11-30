import { Question } from './types';

/**
 * Generate all dynamic questions
 */
export function generateQuestions(): Question[] {
    const questions: Question[] = [
        ...generatePrimeQuestions(),
        ...generateAlphabetQuestions(),
        ...generateSquareQuestions(),
        ...generateCubeQuestions(),
    ];
    return questions;
}

// --- Primes ---

function isPrime(num: number): boolean {
    if (num <= 1) return false;
    if (num <= 3) return true;
    if (num % 2 === 0 || num % 3 === 0) return false;
    for (let i = 5; i * i <= num; i += 6) {
        if (num % i === 0 || num % (i + 2) === 0) return false;
    }
    return true;
}

function generatePrimeQuestions(): Question[] {
    const questions: Question[] = [];
    const subject = 'Mathematics';
    const topic = 'Prime Numbers';

    // Generate questions for numbers 1-1000
    // We don't want to generate 1000 questions, maybe a subset?
    // User said "exhaustive list... list of prime numbers till 1000".
    // Let's generate a good mix. Actually, "Is X prime?" for ALL numbers 1-1000 is a lot (1000 questions).
    // But the user said "exhaustive list". Let's generate for all of them?
    // 1000 objects is not too heavy for memory.

    for (let i = 2; i <= 1000; i++) {
        let level: 1 | 2 | 3 = 1;
        if (i > 100) level = 2;
        if (i > 500) level = 3;

        questions.push({
            id: `prime-${i}`,
            type: 'mcq',
            subject,
            topic,
            level,
            question: `Is ${i} a prime number?`,
            options: ['Yes', 'No'],
            answer: isPrime(i) ? 'Yes' : 'No',
        });
    }
    return questions;
}

// --- Alphabet ---

function generateAlphabetQuestions(): Question[] {
    const questions: Question[] = [];
    const subject = 'General Knowledge';
    const topic = 'Alphabet';
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    // Forward Index (A=1, B=2...)
    for (let i = 0; i < alphabet.length; i++) {
        const char = alphabet[i];
        const index = i + 1;

        // Q: Index of Char
        questions.push({
            id: `alpha-fwd-idx-${char}`,
            type: 'blank',
            subject,
            topic,
            level: 1,
            question: `What is the position of letter '${char}' in the alphabet?`,
            answer: index,
        });

        // Q: Char at Index
        questions.push({
            id: `alpha-fwd-char-${index}`,
            type: 'blank',
            subject,
            topic,
            level: 1,
            question: `Which letter is at position ${index}?`,
            answer: char,
        });
    }

    // Backward Index (Z=1, Y=2...)
    for (let i = 0; i < alphabet.length; i++) {
        const char = alphabet[i];
        const backIndex = 26 - i;

        // Q: Backward Index of Char
        questions.push({
            id: `alpha-back-idx-${char}`,
            type: 'blank',
            subject,
            topic,
            level: 2,
            question: `What is the position of letter '${char}' from the end (Z=1)?`,
            answer: backIndex,
        });
    }

    return questions;
}

// --- Squares ---

function generateSquareQuestions(): Question[] {
    const questions: Question[] = [];
    const subject = 'Mathematics';
    const topic = 'Squares';

    // 1 to 100
    for (let i = 1; i <= 100; i++) {
        let level: 1 | 2 | 3 = 1;
        if (i > 30) level = 2;
        if (i > 60) level = 3;

        const square = i * i;

        // Q: Square of X
        questions.push({
            id: `square-${i}`,
            type: 'blank',
            subject,
            topic,
            level,
            question: `What is ${i}²?`,
            answer: square,
        });

        // Maybe Q: Sqrt of X? (Only for perfect squares)
        // Let's stick to user request "square of numbers".
    }
    return questions;
}

// --- Cubes ---

function generateCubeQuestions(): Question[] {
    const questions: Question[] = [];
    const subject = 'Mathematics';
    const topic = 'Cubes';

    // 1 to 30 (User said "cubes, etc", usually up to 20 or 30 is memorized)
    // Let's go up to 30.
    for (let i = 1; i <= 30; i++) {
        let level: 1 | 2 | 3 = 1;
        if (i > 10) level = 2;
        if (i > 20) level = 3;

        const cube = i * i * i;

        questions.push({
            id: `cube-${i}`,
            type: 'blank',
            subject,
            topic,
            level,
            question: `What is ${i}³?`,
            answer: cube,
        });
    }
    return questions;
}
