
"use client";
import T from "@/components/T";
import { useT } from "@/lib/useT";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
    Smartphone,
    Share,
    PlusSquare,
    Download,
    CheckCircle2,
    MoreVertical,
    ArrowUpRight,
} from "lucide-react";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogCancel,
    AlertDialogAction,
} from "@/components/ui/dialog";
import Image from "next/image";
import { usePwaInstall } from "@/lib/pwa";

const STORAGE_KEY = "volleyball-crew-pwa-prompt-seen";

type Platform = "ios" | "android";

export function PWAInstallModal() {
  const tl = useT();
    const { canInstall, install, installed, isIOS, isAndroid } = usePwaInstall();
    const [open, setOpen] = useState(false);
    const [installing, setInstalling] = useState(false);
    // iOS cannot install from a button, so it keeps the step-by-step guide. Everywhere the browser offers an install prompt
    // (Android, Chrome, Edge, desktop) the modal shows a direct "Install App" button instead.
    const platform: Platform | null = isIOS ? "ios" : isAndroid || canInstall ? "android" : null;
    const installPrompt = canInstall;

    const closeModal = useCallback(() => {
        localStorage.setItem(STORAGE_KEY, "true");
        setOpen(false);
    }, []);

    useEffect(() => {
        if (installed) { localStorage.setItem(STORAGE_KEY, "true"); setOpen(false); return; }
        if (localStorage.getItem(STORAGE_KEY)) return;
        if (platform) setOpen(true);
    }, [installed, platform]);

    const handleInstall = async () => {
        setInstalling(true);
        const ok = await install();
        setInstalling(false);
        if (ok) { localStorage.setItem(STORAGE_KEY, "true"); setOpen(false); } else closeModal();
    };

    if (!platform) return null;

    return (
        <AlertDialog
            open={open}
            onOpenChange={(value) => {
                if (!value) closeModal();
            }}
        >
            <AlertDialogContent className="max-w-110 flex flex-col max-h-[90svh] overflow-hidden bg-bg rounded-3xl p-0 gap-0">
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-none"
                >
                    {/* Hero */}
                    <div className="relative overflow-hidden bg-linear-to-br from-brand/50 to-brand p-5 text-white">

                        <div className="relative flex flex-col gap-2 text-left">
                            <div className="text-xl font-bold tracking-tight text-white">
                                {tl("Take the crew everywhere!")}
                            </div>

                            <div className="text-xs flex items-center text-white/85">
                                {tl("Install Volleyball Crew on your phone for instant access to games, players, and everything.")}
                                <Image
                                    alt={"volleyball"}
                                    src={"/icons/icon-512.png"}
                                    height={500}
                                    width={500}
                                    className="size-12 rounded-xl"
                                />
                            </div>
                        </div>


                    </div>

                    {/* Instructions */}
                    <div className="space-y-3 p-6">
                        {platform === "ios" ? (
                            <>
                                <p className="text-sm font-semibold">
                                    {tl("Add to your iPhone home screen")}
                                </p>

                                <div className="space-y-4">
                                    <Instruction
                                        icon={<Share />}
                                        number="01"
                                        title={tl("Tap the Share button")}
                                        description="At the bottom of Safari."
                                    />

                                    <Instruction
                                        icon={<PlusSquare />}
                                        number="02"
                                        title={tl("Select Add to Home Screen")}
                                        description="Scroll through the Share menu if necessary."
                                    />

                                    <Instruction
                                        icon={<CheckCircle2 />}
                                        number="03"
                                        title={tl("Tap Add")}
                                        description="Find Volleyball Crew on your home screen."
                                    />
                                </div>

                                <div className="rounded-xl bg-muted/50 p-3">
                                    <p className="text-xs text-gray-500 leading-5 text-muted-foreground">
                                        Make sure you&apos;re opening this website in Safari
                                        to follow these installation instructions.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="text-sm font-semibold">
                                    {tl("Install the app")}
                                </p>

                                {installPrompt ? (
                                    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-4">
                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                            <Download className="size-5" />
                                        </div>

                                        <div className="min-w-0">
                                            <p className="text-sm font-medium">
                                                {tl("Ready to install")}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {tl("Add the app directly to your device.")}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <Instruction
                                            icon={<MoreVertical />}
                                            number="01"
                                            title={tl("Open your browser menu")}
                                            description="Tap the three-dot menu in Chrome."
                                        />

                                        <Instruction
                                            icon={<Download />}
                                            number="02"
                                            title={tl("Select Install app")}
                                            description="Or choose Add to Home screen."
                                        />

                                        <Instruction
                                            icon={<CheckCircle2 />}
                                            number="03"
                                            title={tl("Confirm installation")}
                                            description="Your app will appear on your home screen."
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {/* Actions */}
                        <AlertDialogFooter className="-mx-6 -mb-6 flex-col gap-2 border-t-0 bg-transparent p-0 sm:flex-col">
                            {platform === "android" && installPrompt && (
                                <AlertDialogAction
                                    onClick={handleInstall}
                                    disabled={installing}
                                    className="h-12 w-full rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    {installing ? "Installing..." : "Install App"}
                                    <Download className="ml-2 size-4" />
                                </AlertDialogAction>
                            )}

                            <AlertDialogCancel
                                onClick={closeModal}
                                className="h-11 bg-brand w-10/12 mx-auto mb-5 rounded-xl border-0"
                            >
                                {tl("Maybe later")}
                            </AlertDialogCancel>
                        </AlertDialogFooter>

                        
                    </div>
                </motion.div>
            </AlertDialogContent>
        </AlertDialog>
    );
}

function Instruction({
    icon,
    number,
    title,
    description,
}: {
    icon: React.ReactNode;
    number: string;
    title: string;
    description: string;
}) {
    return (
        <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {icon}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-sm font-medium"><T>{title}</T></p>
                <p className="text-xs text-muted-foreground">
                    {description}
                </p>
            </div>

            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                {number}
            </span>
        </div>
    );
}
