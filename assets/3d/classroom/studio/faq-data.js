// Reviewed lesson questions. Plain text only.
window.ECD.faqData = {
  "em-01": [
    {
      "q": "Which hand rule tells me the field around a wire?",
      "a": "Use your right hand for conventional current. Point your thumb along the current and your fingers curl in the field direction. Electron flow in a metal goes the other way. Fleming’s left-hand rule answers a different question about motor force."
    },
    {
      "q": "The field curls around the wire, so why is the answer \"straight up\" or \"to the left\"?",
      "a": "The field around a long straight wire is tangent to a circle at each point. For current coming out of the page (•), the field goes anticlockwise. It points up on the right and left at the top. Current into the page (×) reverses both directions."
    },
    {
      "q": "What actually is magnetic flux?",
      "a": "Magnetic flux Φ measures the field passing through a surface, in webers (Wb). In a uniform field through a flat area A, Φ = BA cos θ. Measure θ from the perpendicular to the surface. A 1 T field straight through 0.2 m² gives 0.2 Wb. A field parallel to the surface gives zero."
    },
    {
      "q": "What's the difference between flux, flux density and flux linkage?",
      "a": "Flux density B is measured in tesla (T). Flux Φ is the total of the perpendicular component of B over an area, in webers. Flux linkage λ adds the flux through each turn. When all N turns link the same flux, λ = NΦ in weber-turns."
    }
  ],
  "em-02": [
    {
      "q": "Why does changing flux induce voltage?",
      "a": "A changing flux linkage induces an electromotive force (EMF). Faraday’s law gives e = −dλ/dt. For N turns linking the same flux, the average EMF is −NΔΦ/Δt. A stationary coil in an unchanging field has no induced EMF. A faster change of the same flux gives a larger average EMF magnitude."
    },
    {
      "q": "What does the induced current oppose?",
      "a": "In a closed conducting loop, the induced current creates a field opposing the change in linked flux. As an approaching magnet increases flux, the loop resists the increase. When the magnet retreats, the loop resists the decrease. This is Lenz’s law. An open loop can still have an induced voltage."
    },
    {
      "q": "Where does the minus sign in Faraday's law come from?",
      "a": "Choose a positive direction around the loop. Curl your right fingers that way and your thumb gives the positive surface normal. Increasing positive flux then gives a negative EMF in your chosen direction. Reversing the reference changes the sign convention and leaves the physical effect unchanged."
    },
    {
      "q": "If I use Faraday's law and the motional EMF formula, do I add them and double the answer?",
      "a": "Count each contribution once. For a sliding rod completing a loop in a steady uniform field, the changing loop area and the magnetic force on moving charges describe the same EMF. With rod, motion and field mutually perpendicular its magnitude is Bℓv. If the field also changes with time, account for both effects in the total flux change."
    }
  ],
  "em-03": [
    {
      "q": "What is inductance, in plain terms?",
      "a": "Inductance measures how much flux linkage changes with current. For a linear coil, λ = LI. An inductance of one henry (H) gives one volt of induced EMF in magnitude when current changes at one ampere per second."
    },
    {
      "q": "Why does an inductor resist changes to current?",
      "a": "A changing current changes the coil’s flux linkage. For constant L, the induced EMF is −L di/dt. It opposes a rise and tends to sustain a falling current. The terminal voltage drop of the ideal inductor, measured where current enters positive, is +L di/dt."
    },
    {
      "q": "Is there back-EMF once DC current is steady?",
      "a": "For a stationary coil with constant flux linkage, the induced EMF is zero. A real winding still has an IR voltage drop. A spinning DC motor is different. Its conductors move through a magnetic field and generate back-EMF even with steady supply current."
    },
    {
      "q": "When I open a switch on a coil, which way does the back-EMF point, and why the spark?",
      "a": "As current falls the coil’s polarity reverses relative to the initial energising voltage. It tends to keep the current flowing in the same direction. For constant inductance, a faster fall makes L × the magnitude of di/dt larger. The resulting voltage can arc across opening contacts. Stored magnetic energy can remain hazardous after switching."
    }
  ],
  "em-04": [
    {
      "q": "Why does the rotor spin instead of just being pulled toward one phase?",
      "a": "Balanced three-phase currents are 120 electrical degrees apart. The stator winding axes are spaced 120 electrical degrees apart too. Their fields add to a rotating field. Relative motion induces rotor currents, and force on the current-carrying bars creates torque."
    },
    {
      "q": "How can I picture the rotating field?",
      "a": "Imagine three fixed coils. Each field grows, shrinks and reverses as its phase current changes. Their vector sum turns steadily with constant magnitude in the ideal balanced model. The field makes one mechanical turn per electrical cycle with two poles, or half a turn with four."
    },
    {
      "q": "Why does changing phase sequence reverse the field?",
      "a": "For a directly supplied three-phase motor, changing ABC to ACB reverses the order of the peaks and the rotating field. Changing ABC to BCA keeps the same sequence. This is a diagram comparison. Actual wiring changes require a licensed electrician and safe isolation."
    },
    {
      "q": "Why does adding poles make the motor slower?",
      "a": "One electrical cycle moves the field through one pole pair. Synchronous field speed is nₛ = 120f/P rpm, with f in hertz and P the total pole count. At 50 Hz, two poles give 3000 rpm, four give 1500 rpm and six give 1000 rpm. An induction rotor under normal motoring load runs slower."
    }
  ],
  "ac-01": [
    {
      "q": "Why do we call it 230 V when the peak is 325 V?",
      "a": "The Australian nominal 230 V is an RMS value. It heats a fixed resistance as much as 230 V DC. For a sine wave, peak voltage is √2 times RMS, so 230 V RMS gives about 325.3 V peak. A meter’s display depends on its mode and waveform limits."
    },
    {
      "q": "Is the RMS value the same as the average value?",
      "a": "A sine wave centred on zero averages to zero over a full cycle. The positive half-cycle average and full-wave rectified average both equal 2/π times peak, about 0.637. RMS is the square root of the mean of the squared values, about 0.707 times peak for that sine wave."
    },
    {
      "q": "When has an AC waveform completed one cycle?",
      "a": "One period ends at the same phase and direction, such as the next rising zero crossing of a sine wave. That is 360 electrical degrees. T = 1/f, so at 50 Hz one cycle takes 0.020 s or 20 ms."
    },
    {
      "q": "Does the peak-to-RMS rule work for any waveform?",
      "a": "The peak divided by √2 rule assumes a sine wave centred on zero. A square wave alternating between +10 V and −10 V has 10 V RMS. For distorted signals use the RMS definition or an appropriate true-RMS instrument within its bandwidth and crest-factor limits."
    }
  ],
  "ac-02": [
    {
      "q": "How do I read voltage from a scope trace?",
      "a": "For a classroom trace, multiply the vertical divisions from minimum to maximum by the effective volts per division. Include the probe factor exactly once. A sine wave centred on zero has peak = peak-to-peak ÷ 2 and RMS = peak ÷ √2. With a DC offset, read each extreme relative to zero."
    },
    {
      "q": "How do I find the frequency from the CRO?",
      "a": "Count the horizontal divisions between matching points one cycle apart, such as successive rising zero crossings. Multiply by time per division to get T in seconds. Then f = 1/T. Four divisions at 5 ms per division give 20 ms and 50 Hz."
    },
    {
      "q": "My multimeter and my CRO disagree. Which one is right?",
      "a": "Compare the same quantity first. A scope displays the waveform and may calculate peak, peak-to-peak or RMS. A meter may report AC-only RMS, AC plus DC, or a sine-calibrated average. Probe scaling, bandwidth and distortion can explain different readings."
    },
    {
      "q": "What's the difference between AC and DC coupling on a scope?",
      "a": "DC coupling retains the steady offset and the varying signal. AC coupling blocks the steady component and acts as a high-pass filter. Slow signals can shrink or change shape. Coupling does not isolate the scope from earth."
    },
    {
      "q": "Can I clip the scope earth lead anywhere?",
      "a": "No. On a typical earthed bench scope the probe common is connected to protective earth. A wrong connection can create a short circuit, shock or arc hazard. Never defeat protective earth. Use the simulated trace here. Mains measurements require authorised personnel, suitable rated equipment and an approved safe method."
    }
  ],
  "ac-03": [
    {
      "q": "Why are current and voltage in phase in a pure resistor?",
      "a": "For an ideal fixed resistor, v = iR at every instant. Current and voltage reach their peaks together. With sinusoidal AC the phase difference is 0° and power factor is 1."
    },
    {
      "q": "Why does current lag voltage by 90° in a pure inductor?",
      "a": "In sinusoidal steady state, v = L di/dt for an ideal inductor. A positive voltage makes current rise immediately. Current rises fastest at the positive voltage peak and reaches its own peak a quarter-cycle later. That is a 90° lag."
    },
    {
      "q": "What does \"current leads voltage\" mean in a capacitor?",
      "a": "For an ideal capacitor, i = C dv/dt. With a sine wave the positive current peak occurs at the rising voltage zero crossing. The voltage peaks a quarter-cycle later, when current is zero. Current leads voltage by 90°."
    },
    {
      "q": "Why does a capacitor pass high frequencies more easily, and an inductor the opposite?",
      "a": "For ideal parts at frequency f, XC = 1/(2πfC) falls as f rises and XL = 2πfL rises. These are reactance magnitudes in ohms with f in hertz, C in farads and L in henries. Increasing L also raises XL at fixed frequency."
    }
  ],
  "ac-04": [
    {
      "q": "What's the difference between resistance and impedance if both are in ohms?",
      "a": "Resistance R is the real part of impedance. For a series RLC circuit, Z = R + j(XL − XC), where j marks the quadrature component. The magnitude is √(R² + (XL − XC)²) Ω when the inputs are in ohms. Positive net reactance is inductive and negative is capacitive."
    },
    {
      "q": "Why is the angle 45° when R equals XL in a series RL circuit?",
      "a": "Take current as the reference. The resistive voltage points along it and the inductive voltage points 90° ahead. Equal R and XL give equal sides of a right triangle, so the supply voltage leads current by 45°."
    },
    {
      "q": "How do I draw the phasor for voltage across the inductor in a series circuit?",
      "a": "Use the same series current as the reference for all voltages. Draw VR along it, VL 90° ahead and VC 90° behind. For ideal components at one frequency the supply is their vector sum. The vertical component is VL − VC."
    },
    {
      "q": "Two sources give different ways to find the phase angle. Which is right?",
      "a": "For a series RL circuit with positive R, the supply voltage leads current by φ = arctan(XL/R) = arccos(VR/Vs). The cosine method alone loses the sign. In a series RLC circuit use the sign of XL − XC to decide lead or lag."
    }
  ],
  "ac-05": [
    {
      "q": "How do I even start a parallel RLC problem?",
      "a": "Take the common RMS voltage V as the reference. For ideal parallel branches, IR = V/R, IL = V/XL and IC = V/XC. Draw IR to the right, IL down and IC up. The supply current magnitude is √(IR² + (IC − IL)²)."
    },
    {
      "q": "When do the parallel inductor and capacitor currents cancel?",
      "a": "In the ideal sinusoidal model IL lags voltage by 90° and IC leads by 90°. The two are 180° apart. Equal magnitudes cancel at the supply even though both branches carry current. Otherwise the difference combines at right angles with IR."
    },
    {
      "q": "How do I handle a series-parallel RLC circuit?",
      "a": "Replace a parallel group by its equivalent impedance using 1/Zp = 1/Z₁ + 1/Z₂. Add any impedances in series with that group. Use complex values throughout. Work back from the supply current to the voltage across the group and then to its branch currents."
    },
    {
      "q": "Is a parallel RLC the opposite of a series RLC at resonance?",
      "a": "With fixed supply voltage, series RLC has minimum impedance R and maximum supply current when the reactances cancel. For ideal R, L and C in separate parallel branches, the reactive currents cancel and only V/R is drawn from the source. Losses limit the peak impedance of a real tuned circuit."
    }
  ],
  "ac-06": [
    {
      "q": "Why is current maximum at resonance in a series RLC circuit?",
      "a": "At fixed supply voltage and constant series resistance, XL = XC cancels the reactive voltage drops. The impedance becomes R and the current reaches V/R. The resonant frequency is f₀ = 1/(2π√(LC)) Hz for L in henries and C in farads."
    },
    {
      "q": "At resonance, can the voltage across L or C be bigger than the supply voltage?",
      "a": "Yes. At series resonance, VL = IXL and VC = IXC have equal magnitudes and opposite phase. They cancel in the sum, yet each can exceed the supply voltage when the reactance exceeds R. Each component must withstand its own voltage."
    },
    {
      "q": "What are harmonics?",
      "a": "Harmonics are sinusoidal components at integer multiples of the fundamental frequency. With a 50 Hz supply the third is 150 Hz, fifth 250 Hz and seventh 350 Hz. Nonlinear loads such as rectifiers can draw pulsed current containing several harmonics."
    },
    {
      "q": "Why do harmonics matter on the neutral?",
      "a": "In a three-phase four-wire star system, balanced fundamental currents cancel in the neutral. For similar nonlinear loads the third harmonic shifts by 3 × 120° = 360°, so those components line up. Three equal 3 A third harmonics give 9 A at 150 Hz in the neutral. Other triplen components can also add."
    }
  ],
  "ac-07": [
    {
      "q": "What's the difference between VA and watts?",
      "a": "Watts measure average real power P, including useful output and losses. For single phase, apparent power S in volt-amperes is RMS volts times RMS amps. Phase displacement or waveform distortion can make P smaller than S. A 1 kVA load at 0.8 power factor takes 800 W."
    },
    {
      "q": "What is reactive power?",
      "a": "Reactive power describes energy exchanged with magnetic and electric fields. For single-phase sine waves Q = VI sin φ in var, using RMS values and φ = voltage angle minus current angle. An inductive load has positive Q and a capacitive load negative Q. The current still heats cables."
    },
    {
      "q": "What does cos φ mean on equipment?",
      "a": "Cos φ describes the displacement between fundamental voltage and current. With sine waves it equals power factor. True power factor is P/S, or kW divided by kVA. Distorted current can lower true power factor even when the fundamental components line up."
    },
    {
      "q": "What's the difference between leading and lagging power factor?",
      "a": "With sine waves, lagging means current peaks after voltage, as in a typical induction motor. Leading means it peaks earlier, as with a capacitor. A power factor of 0.9 alone does not say which way the current is shifted."
    }
  ],
  "ac-08": [
    {
      "q": "Why is a motor correction capacitor usually in parallel?",
      "a": "A shunt capacitor draws leading current at the motor terminals. That offsets some of the motor’s lagging current upstream. For the same motor voltage and mechanical load, the motor itself still draws roughly the same current. The supply cables can carry less."
    },
    {
      "q": "How do the capacitors undo what the motors do?",
      "a": "Take voltage as the reference. If the motors draw 8 A of lagging reactive current and the bank draws 5 A leading, the supply carries 3 A lagging reactive current plus the working component at right angles. The bank does not provide the motor’s shaft power."
    },
    {
      "q": "How do I work out the capacitor size?",
      "a": "For a sinusoidal load going from one lagging power factor to a better lagging value, take φ₁ and φ₂ as the arccosines of those values. Qc = P(tan φ₁ − tan φ₂) gives bank kvar for input P in kW. For each branch, C = Qbranch/(2πfVbranch²) in farads using var, hertz and RMS volts. Star and delta have different branch voltages."
    },
    {
      "q": "Why might the target be 0.95 lagging rather than 1?",
      "a": "When motors unload, fixed capacitors can overcorrect and make the supply current lead. Staging helps match the load. Harmonics and resonance also matter. A target of 0.95 is an example. The site’s distributor requirement is TBC. An isolated bank can retain dangerous charge and requires controlled discharge and proof of de-energisation."
    }
  ],
  "ac-09": [
    {
      "q": "What does it mean that the three phases are 120° apart?",
      "a": "The three fundamental phase voltages reach corresponding peaks one third of a cycle apart in phase sequence. At 50 Hz one cycle takes 20 ms, so the interval is about 6.67 ms."
    },
    {
      "q": "What advantage does 120° spacing give?",
      "a": "With balanced sinusoidal voltages and a balanced linear load, the three instantaneous powers add to constant total power. In a four-wire star circuit the balanced fundamental currents sum to zero at the neutral. An ordinary three-wire delta has no neutral point."
    },
    {
      "q": "Why do two 230 V phases measure 400 V?",
      "a": "Line voltage is the phasor difference of two equal phase-to-neutral voltages 120° apart. Its magnitude is √3 × 230 V ≈ 398.4 V. The Australian nominal pair is 230/400 V at 50 Hz. You’ll also see 240/415 V, still very standard on site and on nameplates."
    },
    {
      "q": "Where does the √3 come from?",
      "a": "For two phase-to-neutral phasors of magnitude V spaced 120° apart, the cosine rule gives Vline² = V² + V² − 2V² cos 120° = 3V². Taking the square root gives Vline = √3 V. In a balanced delta load the same geometry relates line current to winding current."
    }
  ],
  "ac-10": [
    {
      "q": "Is a distribution transformer delta–star or star–delta?",
      "a": "Read the higher-voltage winding first. A delta–star transformer can provide a low-voltage neutral where the star point is brought out. Other arrangements exist. A particular site’s connection is TBC until confirmed from the nameplate, vector group and network drawings."
    },
    {
      "q": "Is the shift of a delta–star transformer always 30°?",
      "a": "The star line voltage is displaced from its corresponding winding voltage by 30° in a balanced set. Delta line voltage is the winding voltage. Connections and polarity set the actual displacement. With the high-voltage reference at 12, Dyn11 has the low-voltage vector at 11 (30° lead) and Dyn1 at 1 (30° lag)."
    },
    {
      "q": "How can two transformers give three-phase power?",
      "a": "An open delta uses two correctly phased transformers on a three-phase source. The line voltages around the output triangle must sum to zero, so VCA = −(VAB + VBC). The two windings establish all three line voltages. A single-phase source alone cannot do that."
    },
    {
      "q": "What's the catch with open delta?",
      "a": "For equal units rated S kVA each and a balanced load, closed delta gives 3S and open delta gives √3 S. That is 57.7% of the original bank rating or 86.6% of the two remaining units’ combined ratings. Two 100 kVA units give about 173.2 kVA. This is ideal capacity arithmetic, not approval to run a damaged bank."
    }
  ],
  "ac-11": [
    {
      "q": "What does the MEN link actually do?",
      "a": "In a typical Australian multiple earthed neutral (MEN) installation the main switchboard link connects neutral to the earthing system. It provides a metallic fault return via the supply neutral. Neutral and exposed metal can still rise above local earth potential. Link location in multi-unit or sub-board arrangements requires licensed verification. AS/NZS 3000 details are TBC."
    },
    {
      "q": "Why is the neutral tied to earth at all?",
      "a": "Earthing establishes a voltage reference. In a healthy MEN system, an active-to-frame fault has a return path through protective conductors, the MEN connection and the supply neutral to the transformer. Soil alone can have too much impedance. Never assume neutral is safe to touch."
    },
    {
      "q": "Why does the neutral carry current if the loads are unbalanced?",
      "a": "With phase currents directed towards the loads and neutral current back to the source, IN = IA + IB + IC as phasors at the same frequency. Equal fundamental currents cancel only with the right angular spacing. Imbalance leaves a return current. Harmonics must be considered separately."
    },
    {
      "q": "What is a broken or floating neutral, and why does it damage appliances?",
      "a": "On a shared three-phase supply an open neutral can let the load star point shift. Two unequal resistive loads can then share a line-to-line voltage in series, with more voltage across the larger resistance. Three connected loads need a star-point calculation. Suspected neutral faults can make metal live. Keep clear and contact the electricity distributor urgently."
    }
  ],
  "ac-12": [
    {
      "q": "Why do we test earth fault-loop impedance?",
      "a": "For a circuit relying on a fuse or breaker for earth-fault disconnection, the whole return loop must allow enough fault current for timely operation. A simple estimate is If ≈ U₀/Zs, using phase-to-earth voltage and loop impedance magnitude. Actual verification depends on the protective device and installation."
    },
    {
      "q": "Why can a smaller breaker allow higher loop impedance?",
      "a": "For similar trip curves and the same required time, a smaller breaker often needs less current to operate. The simple design relation is Zs ≤ U₀/Ia. Ia is the current needed to operate in time, which can be much higher than the rated current. Applicable AS/NZS 3000 limits and corrections are TBC."
    },
    {
      "q": "Why can a loop tester trip an RCD?",
      "a": "A test current returning through earth creates an imbalance that a residual current device (RCD) may detect. Low-current test modes reduce the risk of a trip. Existing leakage can still cause one. Never bypass protection. Live testing requires authorised personnel and an approved method."
    },
    {
      "q": "Does RCD protection remove the need for loop verification?",
      "a": "An RCD alone does not settle the question. Circuit type, socket-outlets, RCD rating and the method of fault protection affect which tests apply. Earth continuity and RCD operation are separate checks. A licensed electrician must confirm the applicable AS/NZS 3000 requirements and local rules. Exact clause and site application are TBC."
    },
    {
      "q": "When do I include cable reactance in fault-loop calculations?",
      "a": "Use the total loop impedance. In a simple series model its magnitude is √(R² + X²), including source and return paths. Reactance matters when it is significant compared with resistance or the available margin. Cable layout, temperature and conductor size matter. Applicable AS/NZS 3008 data and any permitted simplification are TBC."
    }
  ],
  "mch-01": [
    {
      "q": "Why do we use a squirrel-cage rotor?",
      "a": "Bars joined by end rings form a permanently short-circuited rotor winding. The stator field induces current in those closed paths. The cage needs no brushes, slip rings or separate rotor supply, which makes it rugged.\nIn the motor shown here the cage is die-cast aluminium. That means molten aluminium is forced into the slots of the rotor core under pressure. It sets as the bars and end rings in one piece. This is typical, but some other motors use a copper cage.\nThe stator windings in the motor shown here are copper. Some other motors use aluminium windings."
    },
    {
      "q": "Why does most rotor current flow through the bars?",
      "a": "The bars and end rings form low-resistance loops designed to carry torque-producing current. Thin insulated steel laminations carry magnetic flux and restrict circulating eddy currents. Some eddy-current loss remains."
    },
    {
      "q": "How does the rotating field actually make torque?",
      "a": "Relative motion between the field and cage induces bar current. The magnetic field exerts force on each current-carrying bar. For a straight length ℓ at right angles to a uniform field, F = BIℓ. Tangential forces at the rotor radius combine to produce torque in the field direction during motoring."
    },
    {
      "q": "Why is starting current high on a direct-on-line motor?",
      "a": "At standstill the rotor is stationary relative to the frame. The field sweeps past it at full synchronous speed, so slip is 1. The cage acts like a shorted transformer secondary and the supply sees low effective impedance. As speed rises, slip and rotor EMF fall and line current usually falls."
    }
  ],
  "mch-02": [
    {
      "q": "Why do induction motors slip?",
      "a": "In normal motoring the rotor trails the rotating field. This relative motion induces cage current and enables torque. At exact synchronous speed there would be no relative motion and no torque from the fundamental field in the ideal cage model."
    },
    {
      "q": "What does the 120 mean in ns = 120f ÷ P?",
      "a": "One mechanical revolution takes P/2 electrical cycles. At f cycles per second the field turns at 2f/P revolutions per second. Multiplying by 60 gives nₛ = 120f/P rpm. P counts poles. At 50 Hz and four poles the field turns at 1500 rpm."
    },
    {
      "q": "How do I calculate slip?",
      "a": "Slip is s = (nₛ − n)/nₛ, where nₛ is field speed and n is rotor speed. In our four-pole 50 Hz example the rotor runs at 1455 rpm. The difference is 45 rpm, so 45/1500 = 0.03, or 3% slip."
    },
    {
      "q": "What is rotor frequency?",
      "a": "Rotor frequency is the frequency of induced current as seen from the rotor. In normal motoring, fr = s × f using slip as a fraction. At standstill it equals the supply frequency. At 3% slip on 50 Hz, fr = 0.03 × 50 = 1.5 Hz."
    },
    {
      "q": "What is breakdown torque on the speed–torque curve?",
      "a": "Breakdown torque is the maximum steady motoring torque for a given supply voltage and frequency. Near normal speed a heavier load slows the rotor slightly, increasing slip and torque. If the load keeps demanding more than the peak, the motor decelerates and can stall."
    }
  ],
  "mch-03": [
    {
      "q": "Does a wound-rotor motor need slip rings and brushes?",
      "a": "In the conventional wound-rotor starter, three rotating slip rings and stationary brushes connect rotor windings to an external resistance bank. Some designs short the rings and lift the brushes after starting. A cage rotor needs neither for operation."
    },
    {
      "q": "How does external rotor resistance give high starting torque?",
      "a": "Extra rotor resistance can shift peak torque towards standstill and improve starting torque while limiting current. There is an optimum. Excess resistance can reduce starting torque. Resistance is normally reduced as the rotor accelerates."
    },
    {
      "q": "Why not just leave the resistance in all the time?",
      "a": "At a given running load, extra rotor resistance generally increases slip and dissipates more power as heat. Some systems use it for speed control, but starting resistors may only have a short-time duty rating."
    },
    {
      "q": "Are slip rings the same as a commutator?",
      "a": "A slip ring maintains one electrical connection as the shaft turns. A segmented commutator changes which armature coils connect to the brushes and reverses coil current at the required point in rotation. A universal motor uses a commutator."
    }
  ],
  "mch-04": [
    {
      "q": "Why are the voltages different for star and delta on some motors?",
      "a": "In a balanced delta each winding sees the line voltage. In star each sees line voltage divided by √3. A 230 V Δ / 400 V Y motor therefore sees about 230 V per winding at either marked supply. The actual nameplate and maker’s diagram govern the connection."
    },
    {
      "q": "How do I recognise star or delta on a winding diagram?",
      "a": "In star, one end of each winding joins a common point. In delta, the windings form a closed triangle with a line at each corner. Terminal layouts vary. The direction of the links alone cannot identify the circuit. Use the maker’s diagram for interpretation."
    },
    {
      "q": "How does swapping two leads reverse a three-phase motor?",
      "a": "For a directly supplied three-phase motor, exchanging two phases in the diagram reverses phase sequence. The rotating field reverses, so the motor starts in the opposite direction. Real changes require a licensed electrician, safe isolation and confirmation that reversal is safe for the machine."
    },
    {
      "q": "Why might changing the supply phase order fail to reverse a motor?",
      "a": "A variable-frequency drive produces its own output sequence. Its input phase order may have no effect on direction. Reversing one winding’s ends can create a serious fault. Stop and refer unexpected rotation to a licensed electrician who can check the drive settings and circuit against the drawings."
    },
    {
      "q": "How does a star-delta starter reduce starting current?",
      "a": "For a motor rated to run in delta at the supply voltage, star starting gives each winding 1/√3 of its delta voltage. At the same standstill impedance, winding current falls to 1/√3 and supply line current to about one third of direct delta starting. Torque also falls to about one third, so the load must allow acceleration."
    }
  ],
  "mch-05": [
    {
      "q": "Why is a single main winding not self-starting?",
      "a": "The pulsating field can be represented by two equal fields rotating in opposite directions. At standstill their torques cancel while the pulsating field remains. An auxiliary starting effect gives the rotor a preferred direction. A stalled, humming motor can overheat."
    },
    {
      "q": "What does the start winding do?",
      "a": "The auxiliary winding is offset around the stator. A phase difference between its current and the main current creates starting torque. Some motors switch this winding out after starting. Permanent split capacitor motors keep the auxiliary circuit connected."
    },
    {
      "q": "How does a capacitor-start motor work?",
      "a": "The start capacitor in series with the auxiliary winding increases the phase separation between winding currents. This can raise starting torque. A switch or relay removes the start capacitor as speed rises. A separate run capacitor may stay connected."
    },
    {
      "q": "What's the difference between a start capacitor and a run capacitor?",
      "a": "A start capacitor is typically higher in capacitance and intended for brief operation. A run capacitor is designed for continuous AC duty. They are not interchangeable on capacitance alone. Both may hold dangerous charge after isolation. Servicing requires controlled discharge and verification by authorised personnel."
    },
    {
      "q": "What determines the direction of a single-phase capacitor motor?",
      "a": "Direction depends on the relative polarity and phase of the main and auxiliary windings. Reversing both together leaves their relationship unchanged. Turning an AC capacitor around does not change it either. Some motors cannot be reversed externally. Leave connection changes to a licensed electrician following the maker’s diagram."
    }
  ],
  "mch-06": [
    {
      "q": "How does a shaded-pole motor start?",
      "a": "A shorted copper turn surrounds part of a pole. Its induced current delays the changing flux there. The strongest field shifts across the pole face from the unshaded part towards the shaded part. This gives a small starting torque."
    },
    {
      "q": "Why can't I reverse a shaded-pole motor by swapping the supply wires?",
      "a": "Changing the supply polarity reverses the flux in both parts of the pole together. The shaded part still lags the unshaded part. The fixed position of the shading ring sets the normal direction."
    },
    {
      "q": "How are speed settings made on shaded-pole motors?",
      "a": "Some fan motors use winding taps or a matched controller to change torque. At a lower voltage the fan can settle at a lower speed with more slip. Synchronous speed stays the same unless the frequency or pole count changes. Speed control depends on the design and cooling limits."
    },
    {
      "q": "Why can a universal motor run on AC and DC?",
      "a": "In a universal motor the field and armature carry the same series current. On AC both reverse together each half-cycle, keeping torque in the same direction. The laminated magnetic circuit reduces AC losses. Only use supplies covered by the motor rating."
    }
  ],
  "mch-07": [
    {
      "q": "Why does an induction motor slip but a synchronous motor doesn't?",
      "a": "An induction motor needs relative motion to induce rotor current during motoring. A synchronous rotor can lock to the stator field. Under steady load the magnetic axes can have an angular offset while turning at exactly the same speed. Excess load can break synchronism."
    },
    {
      "q": "What does excitation do in a generator?",
      "a": "In a wound-field alternator, rotor field current sets magnetic flux. At fixed speed, more excitation generally raises the generated EMF. On a stand-alone set an automatic voltage regulator adjusts excitation to maintain terminal voltage. On a stiff grid, changing excitation mainly changes reactive power exchange."
    },
    {
      "q": "Is the exciter the same as the AVR?",
      "a": "The automatic voltage regulator (AVR) senses output voltage and controls excitation. The exciter supplies field power. In a common brushless design the exciter produces AC and rotating rectifiers provide DC to the main rotor field."
    },
    {
      "q": "What has to match before an alternator is connected to the grid?",
      "a": "Suitable voltage and frequency, the same phase sequence and acceptable phase-angle difference are all needed. One indication on a synchroscope cannot establish every condition. Protection, synchronism checks and breaker timing also matter. Only authorised operators may parallel a machine under an approved scheme."
    }
  ],
  "mch-08": [
    {
      "q": "What insulation resistance is acceptable for a motor?",
      "a": "Check the exact motor manual. The old “kV + 1” shortcut gives about 1.4 MΩ at 415 V and is unsuitable as a blanket pass rule. TECO’s TEFC manual Rev 08 §4.1.2 gives a different example.\n(415 + 1) × 10 / 1000 = 4.16 MΩ\nIEEE 43-2013 is inactive. Its historical 5 MΩ guidance concerned a one-minute value corrected to 40 °C for most random-wound stators and certain form-wound coils below 1 kV. The applicable Australian motor minimum is TBC. A single reading cannot clear a motor for service.\nBefore disconnecting leads, a licensed electrician must isolate all sources, lock out and tag out, control stored energy and prove dead. Prove–test–prove means checking the tester before and after testing for dead.\nFor the 415 V TECO Te3 winding example, the insulation test ceiling is 500 V DC. Never apply the test to thermistors (PTCs), variable-speed drives or electronics. After testing, discharge windings to earth by the approved method and verify discharge before moving leads."
    },
    {
      "q": "Can a phase-to-phase insulation test check linked windings?",
      "a": "Star or delta links provide a conducting path through copper. That reading cannot show insulation between separate windings. A winding-to-frame test asks a different question. Only a licensed electrician should determine which tests apply.\nBefore disconnecting leads, a licensed electrician must isolate all sources, lock out and tag out, control stored energy and prove dead. Prove–test–prove means checking the tester before and after testing for dead.\nFor the 415 V TECO Te3 winding example, the insulation test ceiling is 500 V DC. Never apply the test to thermistors (PTCs), variable-speed drives or electronics. After testing, discharge windings to earth by the approved method and verify discharge before moving leads."
    },
    {
      "q": "Does a cold motor always have low insulation resistance?",
      "a": "A colder, dry winding normally has higher insulation resistance. When its temperature falls below the dew point, condensation can lower the reading. Compare measurements corrected to the same reference temperature under the maker’s instructions. Low readings require investigation before any return to service."
    },
    {
      "q": "Should a continuity test on windings show low ohms?",
      "a": "Many windings have low DC resistance. Compare like windings at the same temperature, allowing for lead resistance and star or delta paths. Continuity can reveal an open circuit. Similar low readings cannot rule out shorted turns or insulation faults."
    },
    {
      "q": "Can continuity identify all six unmarked winding leads?",
      "a": "On a conventional isolated six-lead motor with three independent windings, continuity can identify the three pairs. It cannot establish starts, finishes or phase order. A licensed electrician must verify polarity and the correct diagram before any connection. Never guess from lead position."
    }
  ],
  "mch-09": [
    {
      "q": "What's the difference between a circuit breaker and a motor overload?",
      "a": "A circuit breaker may protect wiring against overload and short circuit. A motor overload relay responds to sustained overload and typically commands a contactor to open. The motor and cables need coordinated protection. Some motor breakers combine functions."
    },
    {
      "q": "Can a motor overload be used as a circuit breaker?",
      "a": "A conventional overload relay cannot clear a short circuit. A motor protection circuit breaker may include both overload and short-circuit functions. Its ratings, breaking capacity and coordination with other equipment must suit the installation."
    },
    {
      "q": "Should I set the overload to 125% of full-load current?",
      "a": "No universal percentage applies. A relay in the supply line sees line current. Inside a balanced delta it sees winding current, about line current divided by √3. Dial calibration, trip class, duty and manufacturer instructions matter. Australian requirements and the actual setting are TBC for licensed assessment."
    },
    {
      "q": "Why fit thermistors if there's already an overload?",
      "a": "A current-based overload may miss overheating caused by poor cooling. Embedded thermistors respond to local winding temperature. A compatible relay or drive reads the sensor and can initiate a trip. Temperature sensing does not replace short-circuit protection."
    }
  ],
  "mch-10": [
    {
      "q": "Where does the lost energy go in a motor?",
      "a": "Efficiency is mechanical shaft output divided by real electrical input. The difference includes stator and rotor resistance losses, core losses, friction, windage and stray load losses. Most ends up as heat. A 10 kW input and 9 kW shaft output mean 1 kW lost and 90% efficiency."
    },
    {
      "q": "Why can a motor draw substantial current even with no shaft load?",
      "a": "The magnetic field still needs magnetising current, much of it reactive. The motor also draws real power for core losses, friction, windage and winding losses. A high current reading by itself does not tell you the watts being used."
    },
    {
      "q": "Does a lightly loaded motor lose efficiency?",
      "a": "Usually, at sufficiently light load. Core and mechanical losses remain significant as useful output falls. The most efficient operating point depends on the motor and supply. Check the efficiency curve. A motor at zero useful output can still consume real power."
    },
    {
      "q": "What are MEPS, and do they apply to every motor?",
      "a": "MEPS are minimum energy performance standards. Australia’s GEMS (Three Phase Cage Induction Motors) Determination 2019, section 11, covers three-phase cage motors rated from 0.73 kW to below 185 kW, up to 1100 V AC, with 2, 4, 6 or 8 poles. Single-phase motors fall outside it. Section 12 lists exclusions, including certain submersible motors.\nSchedule 1 Table 1 gives minimum efficiency levels equivalent to IE2. Table 2 gives the separate high-efficiency levels equivalent to IE3. Check the model, rating, frequency, pole count and exclusions before deciding which requirements apply."
    }
  ],
  "mch-11": [
    {
      "q": "Why might a motor hum and trip its overload?",
      "a": "A missing phase can prevent a three-phase motor starting. A jammed load, low voltage or winding fault can look similar. Humming alone cannot identify the cause. Stop, keep clear and report it. Repeated starts can rapidly overheat a stalled motor."
    },
    {
      "q": "Why does a three-phase motor burn out when it loses a phase?",
      "a": "Losing a line on a running motor can leave enough torque to keep it turning under light load. Reduced available torque and unbalanced currents can overheat the windings. At rest it may hum without starting. Protection must respond to phase loss under the actual conditions."
    },
    {
      "q": "How can I tell whether a repeated trip points to the motor or the supply?",
      "a": "The trip indication, load and timing are clues. Faults in the supply, starter, drive, cable or motor can look alike. Keep the machine out of use. A single resistance reading cannot rule out other faults.\nBefore disconnecting leads, a licensed electrician must isolate all sources, lock out and tag out, control stored energy and prove dead. Prove–test–prove means checking the tester before and after testing for dead.\nFor the 415 V TECO Te3 winding example, the insulation test ceiling is 500 V DC. Never apply the test to thermistors (PTCs), variable-speed drives or electronics. After testing, discharge windings to earth by the approved method and verify discharge before moving leads."
    },
    {
      "q": "One phase is pulling much higher amps than the others. Why?",
      "a": "A small voltage imbalance can cause much larger current imbalance. Poor connections, unequal winding impedances and winding faults can also do it. One high reading does not identify the cause. Report the imbalance for investigation before continuing operation."
    },
    {
      "q": "Why might a motor circuit trip an RCD repeatedly?",
      "a": "An RCD detects current that fails to return through the monitored conductors. Moisture, insulation damage, cable leakage, drive filters or combined leakage can contribute. Keep the circuit out of use. Never bypass the RCD or repeatedly reset it. A licensed electrician must investigate.\nBefore disconnecting leads, a licensed electrician must isolate all sources, lock out and tag out, control stored energy and prove dead. Prove–test–prove means checking the tester before and after testing for dead.\nFor the 415 V TECO Te3 winding example, the insulation test ceiling is 500 V DC. Never apply the test to thermistors (PTCs), variable-speed drives or electronics. After testing, discharge windings to earth by the approved method and verify discharge before moving leads."
    }
  ]
};
