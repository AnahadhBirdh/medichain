import { useWallet } from '@txnlab/use-wallet-react'
import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ConnectWallet from './components/ConnectWallet'
import HospitalLocator from './components/HospitalLocator'
import PatientAdmission from './components/PatientAdmission'
import Dashboard from './components/Dashboard'
import ParticleBackground from './components/ParticleBackground'
import { useScrollRevealAll } from './hooks/useScrollReveal'

type Tab = 'home' | 'locator' | 'admission' | 'dashboard'

// ── Animated Counter ────────────────────────────────────────────────
const AnimatedCounter = ({ target, suffix = '' }: { target: number; suffix?: string }) => {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const started = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true
        const duration = 1800
        const start = Date.now()
        const tick = () => {
          const elapsed = Date.now() - start
          const progress = Math.min(elapsed / duration, 1)
          const eased = 1 - Math.pow(1 - progress, 3)
          setCount(Math.round(eased * target))
          if (progress < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [target])

  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>
}

// ── ECG Line SVG ────────────────────────────────────────────────────
const ECGLine = () => (
  <svg viewBox="0 0 400 60" className="w-full h-12 opacity-50" preserveAspectRatio="none">
    <path
      d="M0,30 L60,30 L70,30 L80,5 L90,55 L100,5 L110,30 L160,30 L170,15 L180,45 L185,30 L220,30 L230,5 L240,55 L250,5 L260,30 L320,30 L330,20 L340,40 L345,30 L400,30"
      fill="none"
      stroke="#00D4FF"
      strokeWidth="1.5"
      className="ecg-path"
    />
  </svg>
)

// ── Feature Card ────────────────────────────────────────────────────
const FeatureCard = ({
  icon, title, description, color, delay,
}: { icon: string; title: string; description: string; color: string; delay: number }) => (
  <motion.div
    className="holo-card p-6 scan-card"
    initial={{ opacity: 0, y: 40 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: '-50px' }}
    transition={{ duration: 0.6, delay, ease: [0.23, 1, 0.32, 1] }}
  >
    <div
      className="text-3xl mb-4 w-14 h-14 rounded-xl flex items-center justify-center"
      style={{ background: `${color}15`, border: `1px solid ${color}30` }}
    >
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
    <p className="text-sm leading-relaxed" style={{ color: 'rgba(203,213,225,0.7)' }}>{description}</p>
  </motion.div>
)

// ── Step Card ───────────────────────────────────────────────────────
const StepCard = ({ step, title, description, icon, isLast }: {
  step: number; title: string; description: string; icon: string; isLast: boolean
}) => (
  <div className="flex gap-4 items-start">
    <div className="flex flex-col items-center">
      <motion.div
        className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold font-display flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,255,136,0.1))', border: '1px solid rgba(0,212,255,0.4)', color: '#00D4FF' }}
        initial={{ scale: 0, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: step * 0.15 }}
      >
        {icon}
      </motion.div>
      {!isLast && <div className="w-px flex-1 mt-2" style={{ background: 'linear-gradient(180deg, rgba(0,212,255,0.4), transparent)', minHeight: '40px' }} />}
    </div>
    <motion.div
      className="pb-8"
      initial={{ opacity: 0, x: 20 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6, delay: step * 0.15 + 0.1 }}
    >
      <div className="text-xs font-mono mb-1" style={{ color: 'rgba(0,212,255,0.6)' }}>STEP 0{step}</div>
      <h4 className="text-base font-semibold text-white mb-1">{title}</h4>
      <p className="text-sm" style={{ color: 'rgba(203,213,225,0.6)' }}>{description}</p>
    </motion.div>
  </div>
)

// ── Main Home ───────────────────────────────────────────────────────
const Home: React.FC = () => {
  const [openWalletModal, setOpenWalletModal] = useState(false)
  const [activeTab, setActiveTab] = useState<Tab>('home')
  const [scrolled, setScrolled] = useState(false)
  const { activeAddress } = useWallet()
  useScrollRevealAll()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: 'home', label: 'Home', icon: '⬡' },
    { id: 'locator', label: 'Find Hospital', icon: '◎' },
    { id: 'admission', label: 'Admit Patient', icon: '✚' },
    { id: 'dashboard', label: 'Dashboard', icon: '▤' },
  ]

  return (
    <div className="min-h-screen relative overflow-x-hidden" style={{ background: '#050B14' }}>
      {/* Particle canvas */}
      <ParticleBackground />

      {/* Grid overlay */}
      <div className="fixed inset-0 grid-bg pointer-events-none" style={{ zIndex: 1, opacity: 0.4 }} />

      {/* Ambient orbs */}
      <div className="orb orb-cyan fixed pointer-events-none" style={{ width: 600, height: 600, top: -200, left: -200, zIndex: 1 }} />
      <div className="orb orb-green fixed pointer-events-none" style={{ width: 500, height: 500, bottom: -100, right: -100, zIndex: 1 }} />

      {/* ── Navbar ── */}
      <motion.nav
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          background: scrolled ? 'rgba(5,11,20,0.85)' : 'transparent',
          backdropFilter: scrolled ? 'blur(20px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(0,212,255,0.1)' : 'none',
        }}
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* Logo */}
          <button onClick={() => setActiveTab('home')} className="flex items-center gap-3 group">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg animate-heartbeat"
              style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.2), rgba(0,255,136,0.1))', border: '1px solid rgba(0,212,255,0.3)' }}
            >
              ✚
            </div>
            <div>
              <div className="font-display font-bold text-lg gradient-text leading-none">MediChain</div>
              <div className="text-xs" style={{ color: 'rgba(0,212,255,0.5)', letterSpacing: '0.15em' }}>EMERGENCY NETWORK</div>
            </div>
          </button>

          {/* Nav tabs */}
          <div className="hidden md:flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="relative px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300"
                style={{
                  color: activeTab === tab.id ? '#00D4FF' : 'rgba(203,213,225,0.5)',
                  background: activeTab === tab.id ? 'rgba(0,212,255,0.08)' : 'transparent',
                  border: activeTab === tab.id ? '1px solid rgba(0,212,255,0.25)' : '1px solid transparent',
                }}
              >
                <span className="mr-1.5 opacity-70">{tab.icon}</span>
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full"
                    style={{ background: '#00D4FF' }}
                    layoutId="navIndicator"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Connect wallet */}
          <button
            onClick={() => setOpenWalletModal(true)}
            className="neo-btn px-5 py-2.5 text-sm font-semibold"
            style={{ borderRadius: '10px' }}
          >
            {activeAddress ? (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                {activeAddress.slice(0, 4)}...{activeAddress.slice(-4)}
              </span>
            ) : (
              'Connect Wallet'
            )}
          </button>
        </div>
      </motion.nav>

      {/* ── Page Content ── */}
      <div style={{ position: 'relative', zIndex: 2 }}>
        <AnimatePresence mode="wait">
          {activeTab === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
            >
              {/* ── Hero ── */}
              <section className="min-h-screen flex flex-col items-center justify-center text-center px-6 pt-20 pb-16 relative">
                {/* Emergency badge */}
                <motion.div
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8"
                  style={{ background: 'rgba(255,51,102,0.08)', border: '1px solid rgba(255,51,102,0.25)' }}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.6 }}
                >
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  <span className="text-xs font-mono font-semibold" style={{ color: '#FF3366', letterSpacing: '0.15em' }}>
                    ALGORAND TESTNET · LIVE
                  </span>
                </motion.div>

                {/* Hero title */}
                <motion.h1
                  className="font-display font-black leading-none mb-6"
                  style={{ fontSize: 'clamp(3rem, 8vw, 7rem)' }}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
                >
                  <span className="gradient-text-wide">MEDI</span>
                  <span className="text-white">CHAIN</span>
                </motion.h1>

                <motion.p
                  className="font-display font-semibold text-xl md:text-2xl mb-4 tracking-widest"
                  style={{ color: 'rgba(0,212,255,0.7)' }}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.7 }}
                >
                  EMERGENCY RESPONSE NETWORK
                </motion.p>

                <motion.p
                  className="max-w-2xl text-base md:text-lg leading-relaxed mb-4"
                  style={{ color: 'rgba(203,213,225,0.6)' }}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55, duration: 0.7 }}
                >
                  Locate the nearest available hospital, transfer patient records on-chain,
                  and coordinate emergency referrals — all powered by the{' '}
                  <span style={{ color: '#00D4FF' }}>Algorand blockchain</span>.
                </motion.p>

                {/* ECG line */}
                <motion.div
                  className="w-full max-w-lg mb-8"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.65, duration: 0.8 }}
                >
                  <ECGLine />
                </motion.div>

                {/* CTA buttons */}
                <motion.div
                  className="flex flex-wrap gap-4 justify-center"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.6 }}
                >
                  <button
                    onClick={() => setActiveTab('locator')}
                    className="neo-btn neo-btn-primary px-8 py-3.5 text-base font-semibold"
                    style={{ borderRadius: '12px' }}
                  >
                    <span className="mr-2">◎</span> Find Hospital Now
                  </button>
                  <button
                    onClick={() => setActiveTab('admission')}
                    className="neo-btn px-8 py-3.5 text-base font-semibold"
                    style={{ borderRadius: '12px' }}
                  >
                    <span className="mr-2">✚</span> Admit Patient
                  </button>
                </motion.div>

                {/* Floating orbs */}
                <div className="absolute left-8 top-1/3 animate-float opacity-60 pointer-events-none hidden lg:block">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl"
                    style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.2)' }}>🏥</div>
                </div>
                <div className="absolute right-12 top-1/4 animate-float-delay opacity-60 pointer-events-none hidden lg:block">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl"
                    style={{ background: 'rgba(0,255,136,0.06)', border: '1px solid rgba(0,255,136,0.2)' }}>🚑</div>
                </div>
                <div className="absolute right-24 bottom-1/4 animate-float-delay2 opacity-40 pointer-events-none hidden lg:block">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-lg"
                    style={{ background: 'rgba(255,51,102,0.06)', border: '1px solid rgba(255,51,102,0.2)' }}>⛓</div>
                </div>

                {/* Scroll hint */}
                <motion.div
                  className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
                  style={{ color: 'rgba(0,212,255,0.4)' }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.2, duration: 0.8 }}
                >
                  <span className="text-xs font-mono tracking-widest">SCROLL</span>
                  <motion.div
                    className="w-px h-8"
                    style={{ background: 'linear-gradient(180deg, rgba(0,212,255,0.5), transparent)' }}
                    animate={{ scaleY: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                </motion.div>
              </section>

              {/* ── Stats Section ── */}
              <section className="py-20 px-6">
                <div className="max-w-6xl mx-auto">
                  <div className="neon-divider mb-16" />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {[
                      { label: 'Hospitals Connected', value: 120, suffix: '+', color: '#00D4FF' },
                      { label: 'Patients Routed', value: 4800, suffix: '+', color: '#00FF88' },
                      { label: 'On-Chain Transfers', value: 2300, suffix: '+', color: '#00D4FF' },
                      { label: 'Avg Response Time', value: 4, suffix: 'min', color: '#FFB800' },
                    ].map((stat, i) => (
                      <motion.div
                        key={stat.label}
                        className="holo-card p-6 text-center"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1, duration: 0.6 }}
                      >
                        <div className="stat-number text-4xl md:text-5xl mb-2">
                          <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                        </div>
                        <div className="text-xs font-mono tracking-wider" style={{ color: 'rgba(203,213,225,0.5)' }}>
                          {stat.label.toUpperCase()}
                        </div>
                        <div className="neo-progress mt-4">
                          <div className="neo-progress-bar" style={{ width: `${60 + i * 10}%` }} />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ── Features Section ── */}
              <section className="py-20 px-6">
                <div className="max-w-6xl mx-auto">
                  <div className="text-center mb-16">
                    <div className="section-label mb-3">Platform Features</div>
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                      Built for the <span className="gradient-text">Critical Moment</span>
                    </h2>
                    <p className="max-w-xl mx-auto text-sm" style={{ color: 'rgba(203,213,225,0.5)' }}>
                      Every second counts. MediChain removes friction from emergency healthcare using Algorand smart contracts.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <FeatureCard icon="🗺️" title="Real-Time Hospital Locator" color="#00D4FF" delay={0}
                      description="Find the nearest available hospital with live bed count and specialist availability, synced directly from Algorand." />
                    <FeatureCard icon="⛓️" title="On-Chain Medical Records" color="#00FF88" delay={0.1}
                      description="Patient records are hashed and stored immutably on the Algorand blockchain. Privacy-preserving and tamper-proof." />
                    <FeatureCard icon="🚑" title="Emergency Referral System" color="#FF3366" delay={0.2}
                      description="Transfer patients between hospitals with a single transaction. Records follow the patient automatically." />
                    <FeatureCard icon="🤖" title="AI-Powered Recommendations" color="#FFB800" delay={0.3}
                      description="Intelligent routing suggests the best hospital based on severity, location, specialist availability, and capacity." />
                    <FeatureCard icon="📋" title="Pre-Admission Processing" color="#00D4FF" delay={0.4}
                      description="Formalities are handled during transport. Patients arrive ready for immediate treatment with no paperwork delays." />
                    <FeatureCard icon="🔐" title="Consent on Blockchain" color="#00FF88" delay={0.5}
                      description="Patient consent for data sharing is recorded immutably on Algorand, compliant and auditable at every step." />
                  </div>
                </div>
              </section>

              {/* ── How It Works ── */}
              <section className="py-20 px-6">
                <div className="max-w-6xl mx-auto">
                  <div className="neon-divider mb-16" />
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                    <div>
                      <div className="section-label mb-3">Workflow</div>
                      <h2 className="text-3xl md:text-4xl font-bold text-white mb-12">
                        How <span className="gradient-text">MediChain</span> Works
                      </h2>
                      <div>
                        <StepCard step={1} icon="📍" title="Emergency Detected"
                          description="Patient or responder opens MediChain and inputs location and symptoms." isLast={false} />
                        <StepCard step={2} icon="🏥" title="Hospital Located"
                          description="Real-time map shows nearest hospitals with live availability synced from Algorand." isLast={false} />
                        <StepCard step={3} icon="📤" title="Records Transferred"
                          description="Medical history is hashed and sent on-chain to the receiving hospital instantly." isLast={false} />
                        <StepCard step={4} icon="✅" title="Patient Treated"
                          description="Hospital receives complete patient data before arrival. Zero delays, immediate treatment." isLast={true} />
                      </div>
                    </div>

                    {/* Visual panel */}
                    <motion.div
                      className="holo-card scan-card p-8 corner-dec"
                      initial={{ opacity: 0, x: 50 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8 }}
                    >
                      <div className="section-label mb-4">Live Network Status</div>

                      {/* Simulated hospital nodes */}
                      {[
                        { name: 'City General Hospital', beds: 23, specialist: true, status: 'online' },
                        { name: 'Metro Medical Center', beds: 8, specialist: false, status: 'online' },
                        { name: 'Northside Clinic', beds: 0, specialist: true, status: 'offline' },
                        { name: 'St. Raphael Hospital', beds: 45, specialist: true, status: 'online' },
                      ].map((h, i) => (
                        <motion.div
                          key={h.name}
                          className="flex items-center justify-between py-3"
                          style={{ borderBottom: '1px solid rgba(0,212,255,0.07)' }}
                          initial={{ opacity: 0, x: 20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.1 + 0.2 }}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="w-2 h-2 rounded-full"
                              style={{
                                background: h.status === 'online' ? '#00FF88' : '#FF3366',
                                boxShadow: h.status === 'online' ? '0 0 8px rgba(0,255,136,0.7)' : '0 0 8px rgba(255,51,102,0.7)',
                              }}
                            />
                            <div>
                              <div className="text-sm font-medium text-white">{h.name}</div>
                              <div className="text-xs font-mono" style={{ color: 'rgba(0,212,255,0.5)' }}>
                                {h.specialist ? '◆ Specialist' : '○ General'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-display font-bold text-lg" style={{ color: h.beds > 0 ? '#00FF88' : '#FF3366' }}>
                              {h.beds}
                            </div>
                            <div className="text-xs" style={{ color: 'rgba(203,213,225,0.4)' }}>beds</div>
                          </div>
                        </motion.div>
                      ))}

                      <div className="mt-6 p-4 rounded-xl" style={{ background: 'rgba(0,212,255,0.04)', border: '1px solid rgba(0,212,255,0.1)' }}>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs font-mono" style={{ color: 'rgba(0,212,255,0.6)' }}>ALGORAND TESTNET</span>
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                        </div>
                        <div className="text-xs" style={{ color: 'rgba(203,213,225,0.4)' }}>All hospital records verified on-chain. Latest block synced 2s ago.</div>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </section>

              {/* ── Blockchain Section ── */}
              <section className="py-20 px-6">
                <div className="max-w-6xl mx-auto">
                  <div className="neon-divider mb-16" />
                  <div className="text-center mb-16">
                    <div className="section-label mb-3">Blockchain Architecture</div>
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
                      Powered by <span className="gradient-text">Algorand</span>
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { name: 'PatientRegistry', desc: 'Stores hashed patient medical records on-chain', icon: '📋', color: '#00D4FF' },
                      { name: 'HospitalNetwork', desc: 'Hospital registration and live availability updates', icon: '🏥', color: '#00FF88' },
                      { name: 'EmergencyTransfer', desc: 'Immutable transfer protocol between hospitals', icon: '🚑', color: '#FFB800' },
                      { name: 'ConsentManager', desc: 'Patient consent for data sharing stored on-chain', icon: '🔐', color: '#FF3366' },
                    ].map((contract, i) => (
                      <motion.div
                        key={contract.name}
                        className="holo-card p-5"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1 }}
                      >
                        <div className="text-2xl mb-3">{contract.icon}</div>
                        <div className="font-mono text-sm font-semibold mb-2" style={{ color: contract.color }}>{contract.name}</div>
                        <div className="text-xs leading-relaxed" style={{ color: 'rgba(203,213,225,0.5)' }}>{contract.desc}</div>
                        <div className="mt-3 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: contract.color }} />
                          <span className="text-xs font-mono" style={{ color: `${contract.color}80` }}>DEPLOYED</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>

              {/* ── CTA Footer ── */}
              <section className="py-24 px-6 text-center">
                <motion.div
                  className="max-w-2xl mx-auto"
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                >
                  <div className="holo-card p-12 scan-card">
                    <div className="text-4xl mb-4 animate-heartbeat inline-block">🚨</div>
                    <h2 className="text-3xl font-bold text-white mb-4">
                      Ready for an <span className="gradient-text-warm">Emergency?</span>
                    </h2>
                    <p className="text-sm mb-8" style={{ color: 'rgba(203,213,225,0.5)' }}>
                      Connect your Algorand wallet and access the decentralized emergency healthcare network instantly.
                    </p>
                    <div className="flex flex-wrap gap-4 justify-center">
                      <button onClick={() => setActiveTab('locator')}
                        className="neo-btn neo-btn-primary px-8 py-3.5 font-semibold" style={{ borderRadius: '12px' }}>
                        Launch App →
                      </button>
                      <button onClick={() => setOpenWalletModal(true)}
                        className="neo-btn px-8 py-3.5 font-semibold" style={{ borderRadius: '12px' }}>
                        Connect Wallet
                      </button>
                    </div>
                  </div>
                </motion.div>
              </section>

              {/* Footer */}
              <footer className="py-8 px-6 text-center" style={{ borderTop: '1px solid rgba(0,212,255,0.07)' }}>
                <div className="font-display text-sm gradient-text mb-1">MediChain</div>
                <div className="text-xs font-mono" style={{ color: 'rgba(203,213,225,0.3)' }}>
                  Built on Algorand Testnet · AlgoKit Framework · Emergency Response Network
                </div>
              </footer>
            </motion.div>
          ) : (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="max-w-7xl mx-auto px-6 pt-28 pb-20"
            >
              {/* Tab header */}
              <div className="mb-8 flex items-center gap-4 flex-wrap">
                <button
                  onClick={() => setActiveTab('home')}
                  className="text-xs font-mono px-3 py-1.5 rounded-lg transition-all"
                  style={{ color: 'rgba(0,212,255,0.6)', background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.15)' }}
                >
                  ← Back
                </button>
                <div className="neon-divider flex-1" />
                {/* Mobile tab bar */}
                <div className="flex gap-2 flex-wrap">
                  {tabs.filter(t => t.id !== 'home').map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className="px-4 py-1.5 text-xs font-semibold rounded-lg transition-all"
                      style={{
                        background: activeTab === tab.id ? 'rgba(0,212,255,0.12)' : 'rgba(0,212,255,0.04)',
                        border: `1px solid ${activeTab === tab.id ? 'rgba(0,212,255,0.35)' : 'rgba(0,212,255,0.1)'}`,
                        color: activeTab === tab.id ? '#00D4FF' : 'rgba(203,213,225,0.5)',
                      }}
                    >
                      {tab.icon} {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === 'locator' && <HospitalLocator />}
              {activeTab === 'admission' && <PatientAdmission />}
              {activeTab === 'dashboard' && <Dashboard />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ConnectWallet openModal={openWalletModal} closeModal={() => setOpenWalletModal(false)} />
    </div>
  )
}

export default Home
