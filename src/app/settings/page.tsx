"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShieldCheck,
  Lock,
  LogIn,
  LogOut,
  CreditCard,
  Smartphone,
  Building2,
  CheckCircle2,
  AlertCircle,
  Receipt,
  Download,
  ArrowRight,
  Crown,
  QrCode,
  Settings as SettingsIcon,
  User as UserIcon,
} from "lucide-react";
import {
  SUBSCRIPTION_PLANS,
  useAuthSession,
  setStoredAuthUser,
  saveDemoSubscription,
  clearDemoSubscription,
  type DemoPaymentReceipt,
  type PlanId,
} from "@/lib/auth";

type PaymentMethod = "card" | "upi" | "netbanking";
type GatewayStage = "IDLE" | "PROCESSING" | "OTP" | "SUCCESS" | "FAILED";
type SettingsTab = "payment" | "account";

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export default function SettingsPage() {
  const {
    mounted,
    user: currentUser,
    subscription: activeSubscription,
    receipts,
  } = useAuthSession();

  const [activeTab, setActiveTab] = useState<SettingsTab>("payment");

  // Payment gateway states
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>("pro");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardName, setCardName] = useState("Demo Operator");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvv, setCardCvv] = useState("424");
  const [upiId, setUpiId] = useState("operator@okguava");
  const [bankName, setBankName] = useState("Demo State Bank");
  const [gatewayStage, setGatewayStage] = useState<GatewayStage>("IDLE");
  const [gatewayMessage, setGatewayMessage] = useState<string | null>(null);
  const [latestReceipt, setLatestReceipt] =
    useState<DemoPaymentReceipt | null>(null);

  const selectedPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlanId) ||
    SUBSCRIPTION_PLANS[1];

  const handleSignOut = () => {
    setStoredAuthUser(null);
    setGatewayStage("IDLE");
    setLatestReceipt(null);
  };

  const applyTestCard = (type: "success" | "decline") => {
    setGatewayStage("IDLE");
    setGatewayMessage(null);
    if (type === "success") {
      setCardNumber("4242 4242 4242 4242");
      setCardExpiry("12/28");
      setCardCvv("424");
      setCardName(currentUser?.full_name || "Demo Operator");
    } else {
      setCardNumber("4000 0000 0000 0002");
      setCardExpiry("01/27");
      setCardCvv("000");
      setCardName("Decline Test");
    }
  };

  const handleDemoCheckout = () => {
    setGatewayMessage(null);

    if (!currentUser) {
      setGatewayStage("FAILED");
      setGatewayMessage("Please sign in first before activating a plan.");
      return;
    }

    if (selectedPlan.priceInr > 0) {
      if (paymentMethod === "card") {
        const cleanDigits = cardNumber.replace(/\s+/g, "");
        if (cleanDigits.length < 12 || !cardExpiry.trim() || cardCvv.length < 3) {
          setGatewayStage("FAILED");
          setGatewayMessage(
            "Please enter valid demo card details (or click a test preset)."
          );
          return;
        }
      } else if (paymentMethod === "upi" && !upiId.includes("@")) {
        setGatewayStage("FAILED");
        setGatewayMessage("Please enter a valid demo UPI ID (e.g. name@okguava).");
        return;
      }
    }

    setGatewayStage("PROCESSING");

    setTimeout(() => {
      if (selectedPlan.priceInr === 0) {
        const freeReceipt: DemoPaymentReceipt = {
          transactionId: `TXN_FREE_${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          amountInr: 0,
          method: "card",
          methodDetail: "Free Tier Activation",
          userEmail: currentUser.email,
          paidAt: new Date().toISOString(),
          status: "SUCCESS",
        };
        saveDemoSubscription(freeReceipt);
        setLatestReceipt(freeReceipt);
        setGatewayStage("SUCCESS");
        return;
      }

      setGatewayStage("OTP");

      setTimeout(() => {
        const cleanDigits = cardNumber.replace(/\s+/g, "");
        const shouldFail =
          paymentMethod === "card" && cleanDigits.startsWith("4000");

        if (shouldFail) {
          setGatewayStage("FAILED");
          setGatewayMessage(
            "Demo card declined (4000... test card). Switch to 4242... to succeed."
          );
          return;
        }

        const methodDetail =
          paymentMethod === "card"
            ? `Card ending •••• ${cleanDigits.slice(-4)}`
            : paymentMethod === "upi"
            ? `UPI (${upiId})`
            : `NetBanking (${bankName})`;

        const receipt: DemoPaymentReceipt = {
          transactionId: `TXN_DEMO_${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          amountInr: selectedPlan.priceInr,
          method: paymentMethod,
          methodDetail,
          userEmail: currentUser.email,
          paidAt: new Date().toISOString(),
          status: "SUCCESS",
        };
        saveDemoSubscription(receipt);
        setLatestReceipt(receipt);
        setGatewayStage("SUCCESS");
      }, 900);
    }, 850);
  };

  const downloadReceipt = (rec: DemoPaymentReceipt) => {
    const content = [
      "GUAVA & BANANA AI - DEMO PAYMENT RECEIPT",
      "========================================",
      `Transaction ID : ${rec.transactionId}`,
      `Status         : ${rec.status} (DEMO - NO REAL CHARGE)`,
      `Account        : ${rec.userEmail}`,
      `Plan           : ${rec.planName}`,
      `Amount         : INR ${rec.amountInr}`,
      `Payment Method : ${rec.methodDetail}`,
      `Timestamp      : ${new Date(rec.paidAt).toLocaleString()}`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${rec.transactionId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (!mounted) return null;

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4 flex-1 flex flex-col space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
            <SettingsIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Settings & Billing
            </h1>
            <p className="text-muted-foreground text-sm">
              Manage your subscription plan, payment methods, and operator account.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
            <ShieldCheck className="h-4 w-4" />
            Demo Gateway — No Real Charges
          </div>
        </div>
      </div>

      {/* Settings Section Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-xl bg-muted border w-fit">
        {[
          { id: "payment" as const, label: "Payment & Plans", icon: CreditCard },
          { id: "account" as const, label: "Account Profile", icon: UserIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-background text-foreground shadow-sm border"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "account" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6">
            <Card className="shadow-sm rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <UserIcon className="h-5 w-5 text-primary" />
                  Operator Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentUser ? (
                  <>
                    <div className="flex items-center justify-between gap-3 p-4 rounded-xl border bg-muted/30">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-lg">
                          {currentUser.full_name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-base">
                            {currentUser.full_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {currentUser.email}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border bg-primary/10 text-primary border-primary/25">
                        {currentUser.role}
                      </span>
                    </div>

                    <div className="rounded-xl border p-4 space-y-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Session Mode</span>
                        <span className="font-mono">
                          {currentUser.isDemoOffline ? "Demo Offline" : "FastAPI JWT"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Active Subscription</span>
                        <span className="font-semibold text-primary flex items-center gap-1">
                          <Crown className="h-3.5 w-3.5" />
                          {activeSubscription ? activeSubscription.planName : "None"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <Button
                        variant="outline"
                        onClick={() => setActiveTab("payment")}
                      >
                        <CreditCard className="mr-2 h-4 w-4" />
                        Manage Payment Plan
                      </Button>
                      <Button variant="destructive" onClick={handleSignOut}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4 py-2">
                    <p className="text-sm text-muted-foreground">
                      You are not signed in yet. Sign in to manage your account
                      and activate a subscription plan.
                    </p>
                    <Link href="/auth">
                      <Button className="rounded-xl">
                        <LogIn className="mr-2 h-4 w-4" />
                        Go to Login
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-6">
            <Card className="shadow-sm rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-primary" />
                  Billing History
                </CardTitle>
              </CardHeader>
              <CardContent>
                {receipts.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 text-center">
                    No demo transactions yet. Select a plan in the Payment & Plans
                    tab to test checkout.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto">
                    {receipts.map((r) => (
                      <div
                        key={r.transactionId}
                        className="flex items-center justify-between text-xs p-3 rounded-xl border bg-muted/30"
                      >
                        <div>
                          <div className="font-semibold">{r.planName}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">
                            {r.transactionId} • {r.methodDetail}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="font-bold">₹{r.amountInr}</div>
                            <div className="text-[10px] text-emerald-600 font-semibold">
                              {r.status}
                            </div>
                          </div>
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => downloadReceipt(r)}
                            aria-label="Download receipt"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Current Subscription & Transaction History */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="shadow-sm rounded-2xl border-primary/25">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="h-4 w-4 text-primary" />
                  Current Plan Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentUser ? (
                  <div className="rounded-xl border bg-muted/40 p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Signed in as</span>
                      <span className="font-semibold">{currentUser.email}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Active Plan</span>
                      <span className="font-bold text-primary">
                        {activeSubscription
                          ? activeSubscription.planName
                          : "None selected"}
                      </span>
                    </div>
                    {activeSubscription && (
                      <div className="pt-2 flex justify-between items-center border-t">
                        <span className="text-[11px] text-muted-foreground">
                          {activeSubscription.methodDetail}
                        </span>
                        <Button
                          variant="link"
                          size="xs"
                          onClick={clearDemoSubscription}
                          className="text-xs text-destructive px-0"
                        >
                          Cancel Plan
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-3 text-xs">
                    <p className="text-amber-800 dark:text-amber-200 font-medium">
                      Sign in to link a subscription plan and payment receipt to
                      your operator account.
                    </p>
                    <Link href="/auth">
                      <Button size="sm" className="rounded-lg">
                        <LogIn className="mr-1.5 h-3.5 w-3.5" />
                        Sign In Now
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>

            {receipts.length > 0 && (
              <Card className="shadow-sm rounded-2xl">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Receipt className="h-4 w-4 text-primary" />
                    Recent Payment Receipts
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 max-h-60 overflow-y-auto">
                  {receipts.slice(0, 6).map((r) => (
                    <div
                      key={r.transactionId}
                      className="flex items-center justify-between text-xs p-2.5 rounded-xl border bg-muted/30"
                    >
                      <div>
                        <div className="font-semibold">{r.planName}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {r.transactionId}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="font-bold">₹{r.amountInr}</div>
                          <div className="text-[10px] text-emerald-600 font-semibold">
                            {r.status}
                          </div>
                        </div>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => downloadReceipt(r)}
                          aria-label="Download receipt"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* RIGHT: Plan Selector + Payment Method Checkout */}
          <div className="lg:col-span-7 space-y-5">
            <div className="grid sm:grid-cols-3 gap-3">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = selectedPlanId === plan.id;
                return (
                  <motion.button
                    key={plan.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      setGatewayStage("IDLE");
                      setGatewayMessage(null);
                    }}
                    className={`relative text-left rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/25 shadow-sm"
                        : "bg-card hover:border-primary/40"
                    }`}
                  >
                    {plan.popular && (
                      <span className="absolute -top-2.5 right-3 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                        Popular
                      </span>
                    )}
                    <div>
                      <div className="text-sm font-bold">{plan.name}</div>
                      <div className="mt-1.5 flex items-baseline gap-1">
                        <span className="text-2xl font-extrabold">
                          ₹{plan.priceInr}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {plan.billingCycle}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 leading-snug">
                        {plan.tagline}
                      </p>
                    </div>
                    <ul className="mt-3 space-y-1.5 border-t pt-2.5">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="text-[11px] text-muted-foreground flex items-start gap-1.5"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.button>
                );
              })}
            </div>

            <Card className="shadow-sm rounded-2xl">
              <CardHeader className="border-b pb-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-primary" />
                    Payment Checkout — {selectedPlan.name}
                  </CardTitle>
                  <span className="text-sm font-bold text-primary">
                    Total: ₹{selectedPlan.priceInr}{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      {selectedPlan.billingCycle}
                    </span>
                  </span>
                </div>
              </CardHeader>

              <CardContent className="p-6">
                <AnimatePresence mode="wait">
                  {gatewayStage === "PROCESSING" || gatewayStage === "OTP" ? (
                    <motion.div
                      key="gw-processing"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="py-12 flex flex-col items-center text-center space-y-4"
                    >
                      <div className="h-14 w-14 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                      <div className="space-y-1">
                        <h3 className="font-bold text-base">
                          {gatewayStage === "PROCESSING"
                            ? "Connecting to Demo Payment Gateway..."
                            : "Simulating 3D-Secure / OTP Verification..."}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Authorizing ₹{selectedPlan.priceInr} for{" "}
                          {selectedPlan.name}
                        </p>
                      </div>
                    </motion.div>
                  ) : gatewayStage === "SUCCESS" && latestReceipt ? (
                    <motion.div
                      key="gw-success"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-5"
                    >
                      <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex items-start gap-3">
                        <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-bold text-emerald-700 dark:text-emerald-300">
                            Demo Payment Successful — Plan Activated!
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Your subscription receipt has been saved to your
                            browser session.
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border bg-muted/30 p-4 space-y-2.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">
                            Transaction ID
                          </span>
                          <span className="font-mono font-semibold">
                            {latestReceipt.transactionId}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Plan</span>
                          <span className="font-semibold">
                            {latestReceipt.planName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Amount Paid</span>
                          <span className="font-bold">
                            ₹{latestReceipt.amountInr} (Demo)
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Method</span>
                          <span>{latestReceipt.methodDetail}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Account</span>
                          <span>{latestReceipt.userEmail}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3">
                        <Button
                          variant="outline"
                          onClick={() => downloadReceipt(latestReceipt)}
                        >
                          <Download className="mr-2 h-4 w-4" />
                          Download Receipt
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setGatewayStage("IDLE")}
                        >
                          Switch Plan
                        </Button>
                        <Link href="/analyze" className="ml-auto">
                          <Button>
                            Start Analyzing
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="gw-form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-5"
                    >
                      {selectedPlan.priceInr > 0 ? (
                        <>
                          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-muted border">
                            {[
                              { id: "card", label: "Card", icon: CreditCard },
                              { id: "upi", label: "UPI", icon: Smartphone },
                              {
                                id: "netbanking",
                                label: "NetBanking",
                                icon: Building2,
                              },
                            ].map((m) => {
                              const Icon = m.icon;
                              const active = paymentMethod === m.id;
                              return (
                                <motion.button
                                  key={m.id}
                                  type="button"
                                  whileTap={{ scale: 0.97 }}
                                  onClick={() => {
                                    setPaymentMethod(m.id as PaymentMethod);
                                    setGatewayMessage(null);
                                  }}
                                  className={`relative flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                    active
                                      ? "text-foreground"
                                      : "text-muted-foreground hover:text-foreground"
                                  }`}
                                >
                                  {active && (
                                    <motion.span
                                      layoutId="settings-pay-method"
                                      className="absolute inset-0 rounded-lg bg-background shadow-sm border"
                                      transition={{
                                        type: "spring",
                                        stiffness: 500,
                                        damping: 32,
                                      }}
                                    />
                                  )}
                                  <Icon className="h-3.5 w-3.5 relative z-10" />
                                  <span className="relative z-10">{m.label}</span>
                                </motion.button>
                              );
                            })}
                          </div>

                          {paymentMethod === "card" && (
                            <div className="space-y-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] text-muted-foreground">
                                  Test Presets:
                                </span>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="xs"
                                  onClick={() => applyTestCard("success")}
                                >
                                  Success Card (4242...)
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  onClick={() => applyTestCard("decline")}
                                >
                                  Declined Card (4000...)
                                </Button>
                              </div>

                              <div className="space-y-1.5">
                                <label className="text-xs font-medium text-muted-foreground">
                                  Demo Card Number
                                </label>
                                <input
                                  type="text"
                                  value={cardNumber}
                                  onChange={(e) =>
                                    setCardNumber(formatCardNumber(e.target.value))
                                  }
                                  placeholder="4242 4242 4242 4242"
                                  className="w-full h-10 px-3 rounded-lg border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                                />
                              </div>

                              <div className="grid grid-cols-3 gap-3">
                                <div className="col-span-3 sm:col-span-1 space-y-1.5">
                                  <label className="text-xs font-medium text-muted-foreground">
                                    Cardholder
                                  </label>
                                  <input
                                    type="text"
                                    value={cardName}
                                    onChange={(e) => setCardName(e.target.value)}
                                    className="w-full h-10 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                                  />
                                </div>
                                <div className="col-span-2 sm:col-span-1 space-y-1.5">
                                  <label className="text-xs font-medium text-muted-foreground">
                                    Expiry (MM/YY)
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={5}
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(e.target.value)}
                                    className="w-full h-10 px-3 rounded-lg border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                                  />
                                </div>
                                <div className="col-span-1 space-y-1.5">
                                  <label className="text-xs font-medium text-muted-foreground">
                                    CVV
                                  </label>
                                  <input
                                    type="password"
                                    maxLength={4}
                                    value={cardCvv}
                                    onChange={(e) =>
                                      setCardCvv(
                                        e.target.value.replace(/\D/g, "")
                                      )
                                    }
                                    className="w-full h-10 px-3 rounded-lg border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {paymentMethod === "upi" && (
                            <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-center">
                              <div className="space-y-2">
                                <label className="text-xs font-medium text-muted-foreground">
                                  Demo UPI ID
                                </label>
                                <input
                                  type="text"
                                  value={upiId}
                                  onChange={(e) => setUpiId(e.target.value)}
                                  placeholder="operator@okguava"
                                  className="w-full h-10 px-3 rounded-lg border bg-background text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                                />
                                <p className="text-[11px] text-muted-foreground">
                                  Enter any UPI handle containing <code>@</code>{" "}
                                  to simulate instant UPI approval.
                                </p>
                              </div>
                              <div className="p-3 rounded-xl border bg-muted/40 flex flex-col items-center gap-1">
                                <QrCode className="h-16 w-16 text-foreground/80" />
                                <span className="text-[10px] font-mono text-muted-foreground">
                                  DEMO UPI QR
                                </span>
                              </div>
                            </div>
                          )}

                          {paymentMethod === "netbanking" && (
                            <div className="space-y-2">
                              <label className="text-xs font-medium text-muted-foreground">
                                Select Demo Bank
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                {[
                                  "Demo State Bank",
                                  "Demo HDFC Bank",
                                  "Demo ICICI Bank",
                                  "Demo Axis Bank",
                                ].map((bank) => (
                                  <button
                                    key={bank}
                                    type="button"
                                    onClick={() => setBankName(bank)}
                                    className={`p-3 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer ${
                                      bankName === bank
                                        ? "border-primary bg-primary/10 text-primary font-semibold"
                                        : "hover:bg-muted/40"
                                    }`}
                                  >
                                    {bank}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground">
                          The <strong>Starter</strong> tier is free in this demo.
                          Click below to activate it for your signed-in account.
                        </div>
                      )}

                      {gatewayStage === "FAILED" && gatewayMessage && (
                        <div className="p-3 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{gatewayMessage}</span>
                        </div>
                      )}

                      <Button
                        type="button"
                        size="lg"
                        onClick={handleDemoCheckout}
                        className="w-full"
                      >
                        <Lock className="mr-2 h-4 w-4" />
                        {selectedPlan.priceInr === 0
                          ? "Activate Starter Plan (Free)"
                          : `Pay ₹${selectedPlan.priceInr} (Demo Checkout)`}
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
