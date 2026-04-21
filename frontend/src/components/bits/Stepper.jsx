import { Children, Fragment, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import "./Stepper.css";

const MotionButton = motion.button;
const MotionDiv = motion.div;
const MotionPath = motion.path;
const MotionSpan = motion.span;

function Stepper({
  children,
  initialStep = 1,
  onStepChange = () => {},
  onFinalStepCompleted = () => {},
  nextButtonText = "Continue",
  completeButtonText = "Confirm booking",
  backButtonText = "Back",
  disableStepIndicators = false,
  isCompleting = false,
  className = "",
}) {
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [direction, setDirection] = useState(0);
  const stepsArray = Children.toArray(children);
  const totalSteps = stepsArray.length;
  const isCompleted = currentStep > totalSteps;
  const isLastStep = currentStep === totalSteps;

  const updateStep = (newStep) => {
    setCurrentStep(newStep);
    onStepChange(newStep);
  };

  const handleBack = () => {
    if (currentStep <= 1 || isCompleting) {
      return;
    }

    setDirection(-1);
    updateStep(currentStep - 1);
  };

  const handleNext = () => {
    if (isCompleting || isLastStep) {
      return;
    }

    setDirection(1);
    updateStep(currentStep + 1);
  };

  const handleComplete = async () => {
    if (isCompleting) {
      return;
    }

    const result = await onFinalStepCompleted();

    if (result === false) {
      return;
    }

    setDirection(1);
    setCurrentStep(totalSteps + 1);
  };

  return (
    <div className={`stepper ${className}`.trim()}>
      <div className="step-circle-container">
        <div className="step-indicator-row">
          {stepsArray.map((_, index) => {
            const stepNumber = index + 1;
            const isNotLastStep = index < totalSteps - 1;

            return (
              <Fragment key={stepNumber}>
                <StepIndicator
                  step={stepNumber}
                  currentStep={currentStep}
                  disableStepIndicators={disableStepIndicators || isCompleting}
                  onClickStep={(clickedStep) => {
                    setDirection(clickedStep > currentStep ? 1 : -1);
                    updateStep(clickedStep);
                  }}
                />
                {isNotLastStep && (
                  <StepConnector isComplete={currentStep > stepNumber} />
                )}
              </Fragment>
            );
          })}
        </div>

        <StepContentWrapper
          isCompleted={isCompleted}
          currentStep={currentStep}
          direction={direction}
        >
          {stepsArray[currentStep - 1]}
        </StepContentWrapper>

        {!isCompleted && (
          <div className="footer-container">
            <div
              className={`footer-nav ${currentStep !== 1 ? "spread" : "end"}`}
            >
              {currentStep !== 1 && (
                <button
                  type="button"
                  className="stepper-button stepper-button--ghost"
                  onClick={handleBack}
                  disabled={isCompleting}
                >
                  {backButtonText}
                </button>
              )}
              <button
                type="button"
                className="stepper-button stepper-button--primary"
                onClick={isLastStep ? handleComplete : handleNext}
                disabled={isCompleting}
              >
                {isCompleting
                  ? "Processing..."
                  : isLastStep
                    ? completeButtonText
                    : nextButtonText}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StepContentWrapper({
  isCompleted,
  currentStep,
  direction,
  children,
}) {
  const [parentHeight, setParentHeight] = useState(0);

  return (
    <MotionDiv
      className="step-content-default"
      style={{ position: "relative", overflow: "hidden" }}
      animate={{ height: isCompleted ? 0 : parentHeight }}
      transition={{ type: "spring", duration: 0.4 }}
    >
      <AnimatePresence initial={false} mode="sync" custom={direction}>
        {!isCompleted && (
          <SlideTransition
            key={currentStep}
            direction={direction}
            onHeightReady={(height) => setParentHeight(height)}
          >
            {children}
          </SlideTransition>
        )}
      </AnimatePresence>
    </MotionDiv>
  );
}

function SlideTransition({ children, direction, onHeightReady }) {
  const containerRef = useRef(null);

  useLayoutEffect(() => {
    if (containerRef.current) {
      onHeightReady(containerRef.current.offsetHeight);
    }
  }, [children, onHeightReady]);

  return (
    <MotionDiv
      ref={containerRef}
      custom={direction}
      variants={stepVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={{ duration: 0.35 }}
      style={{ position: "absolute", inset: 0, top: 0 }}
    >
      {children}
    </MotionDiv>
  );
}

const stepVariants = {
  enter: (direction) => ({
    x: direction >= 0 ? "-100%" : "100%",
    opacity: 0,
  }),
  center: {
    x: "0%",
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction >= 0 ? "40%" : "-40%",
    opacity: 0,
  }),
};

export function Step({ children }) {
  return <div className="step-default">{children}</div>;
}

function StepIndicator({
  step,
  currentStep,
  onClickStep,
  disableStepIndicators,
}) {
  const status =
    currentStep === step
      ? "active"
      : currentStep < step
        ? "inactive"
        : "complete";

  return (
    <MotionButton
      type="button"
      className="step-indicator"
      style={
        disableStepIndicators ? { pointerEvents: "none", opacity: 0.55 } : {}
      }
      onClick={() => {
        if (step !== currentStep && !disableStepIndicators) {
          onClickStep(step);
        }
      }}
      animate={status}
      initial={false}
    >
      <MotionSpan
        className="step-indicator-inner"
        variants={{
          inactive: { scale: 1, backgroundColor: "#13304c", color: "#8aaccc" },
          active: { scale: 1, backgroundColor: "#ffb84d", color: "#08131f" },
          complete: { scale: 1, backgroundColor: "#34d0b6", color: "#08131f" },
        }}
        transition={{ duration: 0.25 }}
      >
        {status === "complete" ? (
          <CheckIcon className="check-icon" />
        ) : status === "active" ? (
          <span className="active-dot" />
        ) : (
          <span className="step-number">{step}</span>
        )}
      </MotionSpan>
    </MotionButton>
  );
}

function StepConnector({ isComplete }) {
  return (
    <div className="step-connector">
      <MotionDiv
        className="step-connector-inner"
        variants={{
          incomplete: { width: 0, backgroundColor: "transparent" },
          complete: { width: "100%", backgroundColor: "#34d0b6" },
        }}
        initial={false}
        animate={isComplete ? "complete" : "incomplete"}
        transition={{ duration: 0.35 }}
      />
    </div>
  );
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <MotionPath
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

export default Stepper;
