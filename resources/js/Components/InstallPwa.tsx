import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallPwa() {
    const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [installed, setInstalled] = useState(false);
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        const onPrompt = (event: Event) => {
            event.preventDefault();
            setPrompt(event as BeforeInstallPromptEvent);
        };

        const onInstalled = () => {
            setInstalled(true);
            setPrompt(null);
        };

        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);

        if (window.matchMedia('(display-mode: standalone)').matches) {
            setInstalled(true);
        }

        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    if (installed || hidden || prompt === null) {
        return null;
    }

    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={async () => {
                    await prompt.prompt();
                    const choice = await prompt.userChoice;

                    if (choice.outcome === 'accepted') {
                        setInstalled(true);
                    }

                    setPrompt(null);
                }}
                className="btn-ghost w-full px-3 py-2 text-[12.5px]"
            >
                Установить приложение
            </button>
            <button
                type="button"
                onClick={() => setHidden(true)}
                aria-label="Скрыть предложение установки"
                className="shrink-0 px-1 text-xs text-neutral-600 hover:text-neutral-400"
            >
                ×
            </button>
        </div>
    );
}
