export default function WelcomePage() {
    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="glass-card p-8 max-w-md w-full text-center space-y-6 animate-fade-in">
                <h1 className="text-4xl font-bold gradient-text">
                    Welcome to StudyApp
                </h1>
                <p className="text-slate-300 text-lg">
                    Adaptive Learning Platform
                </p>
                <div className="space-y-3">
                    <a href="/auth/login" className="btn btn-primary block">
                        Get Started
                    </a>
                    <p className="text-sm text-slate-400">
                        Practice smarter with intelligent feedback
                    </p>
                </div>
            </div>
        </div>
    );
}
