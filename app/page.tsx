"use client"

import { useState, useEffect } from "react"
import { GeistSans } from "geist/font/sans"
import SimulationDiagram from "@/components/simulation-diagram"

interface ToolMapping {
  mock: string
}

interface Tools {
  [key: string]: ToolMapping
}

interface Message {
  id: string
  sender: string
  label: string
  description: string
  path: string
  direction: "forward" | "backward"
}

interface Scenario {
  id: string
  name: string
  description: string
  messages: Message[]
}

interface DiagramData {
  tools: Tools
  scenarios: Scenario[]
}

interface Node {
  id: string
  label: string
  type: "brain" | "user" | "mock-tool" | "agent-loop" | "agent-tool" | "cluster"
  x?: number
  y?: number
  width?: number
  height?: number
  radius?: number
  children?: string[] // For clusters
}

interface Link {
  source: string
  target: string
  id: string
  direction?: "forward" | "backward" // Add direction to Link interface
}

export default function Home() {
  const [diagramData, setDiagramData] = useState<DiagramData | null>(null)
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null)
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      const res = await fetch("/data.json")
      const data: DiagramData = await res.json()
      setDiagramData(data)
      if (data.scenarios.length > 0) {
        setSelectedScenario(data.scenarios[0])
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isPlaying && selectedScenario) {
      interval = setInterval(() => {
        setCurrentMessageIndex((prevIndex) => {
          if (prevIndex < selectedScenario.messages.length - 1) {
            return prevIndex + 1
          } else {
            setIsPlaying(false)
            return prevIndex
          }
        })
      }, 2000) // Animate every 2 seconds
    }
    return () => clearInterval(interval)
  }, [isPlaying, selectedScenario])

  const handleNext = () => {
    if (selectedScenario) {
      setCurrentMessageIndex((prevIndex) => Math.min(prevIndex + 1, selectedScenario.messages.length - 1))
      setIsPlaying(false)
    }
  }

  const handlePlay = () => {
    if (selectedScenario) {
      if (currentMessageIndex === selectedScenario.messages.length - 1) {
        setCurrentMessageIndex(0) // Reset if at the end
      }
      setIsPlaying(true)
    }
  }

  const handleReset = () => {
    setCurrentMessageIndex(0)
    setIsPlaying(false)
  }

  const handleScenarioSelect = (scenario: Scenario) => {
    setSelectedScenario(scenario)
    setCurrentMessageIndex(0)
    setIsPlaying(false)
  }

  const currentMessage = selectedScenario ? selectedScenario.messages[currentMessageIndex] : null

  // Derive nodes and links for the diagram from the fetched data
  const diagramNodes: Node[] = []
  const diagramLinks: Link[] = []

  if (diagramData) {
    // Add clusters
    diagramNodes.push(
      {
        id: "simulation-env",
        label: "Simulation Environment (powered by Veris)",
        type: "cluster",
        children: ["turn-taker-brain", "simulated-user", ...Object.values(diagramData.tools).map((t) => t.mock)],
      },
      {
        id: "agent-under-training",
        label: "Agent Under Training",
        type: "cluster",
        children: ["agent-reasoning-loop", ...Object.keys(diagramData.tools)],
      },
    )

    // Add core nodes
    diagramNodes.push(
      { id: "turn-taker-brain", label: "Turn Taker Brain", type: "brain" },
      { id: "simulated-user", label: "Simulated User", type: "user" },
      { id: "agent-reasoning-loop", label: "Agent Reasoning Loop", type: "agent-loop" },
    )

    // Add agent tools and mock tools
    Object.entries(diagramData.tools).forEach(([agentTool, { mock }]) => {
      diagramNodes.push({ id: agentTool, label: agentTool, type: "agent-tool" })
      diagramNodes.push({ id: mock, label: mock, type: "mock-tool" })
    })

    // Add initial links (these are hardcoded for now, will be dynamic with messages later)
    // For now, I'll keep the initial hardcoded links from simulation-diagram.tsx
    // and will refine this when integrating messages fully.
    diagramLinks.push(
      { source: "turn-taker-brain", target: "simulated-user", id: "brain-to-user" },
      { source: "turn-taker-brain", target: "mock-lookup-transactions", id: "brain-to-mock-lookup" },
      { source: "turn-taker-brain", target: "mock-freeze-card", id: "brain-to-mock-freeze" },
      { source: "turn-taker-brain", target: "mock-file-fraud-claim", id: "brain-to-mock-fraud" },

      { source: "agent-reasoning-loop", target: "lookup-transactions", id: "agent-to-lookup" },
      { source: "agent-reasoning-loop", target: "freeze-card", id: "agent-to-freeze" },
      { source: "agent-reasoning-loop", target: "file-fraud-claim", id: "agent-to-fraud" },

      { source: "agent-reasoning-loop", target: "turn-taker-brain", id: "agent-loop-to-brain" },

      { source: "lookup-transactions", target: "mock-lookup-transactions", id: "agent-tool-to-mock-lookup" },
      { source: "freeze-card", target: "mock-freeze-card", id: "agent-tool-to-mock-freeze" },
      { source: "file-fraud-claim", target: "mock-file-fraud-claim", id: "agent-tool-to-mock-fraud" },
      { source: "simulated-user", target: "turn-taker-brain", id: "simulated-user-to-brain" },
      { source: "turn-taker-brain", target: "agent-reasoning-loop", id: "brain-to-agent-loop" },
    )
  }

  if (!diagramData) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-foreground">
        Loading simulation data...
      </div>
    )
  }

  return (
    <div className={`flex h-screen w-full bg-background text-foreground ${GeistSans.className}`}>
      {/* Sidebar */}
      <aside className="w-80 border-r border-border p-6 flex flex-col">
        <h1 className="text-2xl font-bold mb-2 text-balance">Veris Simulation Visualizer</h1>
        <p className="text-muted-foreground text-sm mb-6 text-pretty">
          Explore how an agent under training exchanges information with the Veris simulation environment. Pick a
          scenario to replay the orchestration between mocked tools, the brain, and the simulated user.
        </p>
        <div className="flex-grow space-y-4">
          {diagramData.scenarios.map((scenario) => (
            <div
              key={scenario.id}
              className={`bg-card border rounded-lg p-4 cursor-pointer transition-colors ${
                selectedScenario?.id === scenario.id ? "border-primary" : "border-border hover:bg-muted"
              }`}
              onClick={() => handleScenarioSelect(scenario)}
            >
              <h2 className="font-semibold text-lg mb-1">{scenario.name}</h2>
              <p className="text-muted-foreground text-sm">{scenario.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-center space-x-4">
          <button
            onClick={handlePlay}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/80 transition-colors disabled:opacity-50"
            disabled={isPlaying || !selectedScenario || currentMessageIndex === selectedScenario.messages.length - 1}
          >
            Play
          </button>
          <button
            onClick={handleNext}
            className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors disabled:opacity-50"
            disabled={!selectedScenario || currentMessageIndex === selectedScenario.messages.length - 1}
          >
            Next
          </button>
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-muted text-muted-foreground rounded-md hover:bg-muted/80 transition-colors"
          >
            Reset
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col">
        {/* Diagram Area */}
        <section className="flex-1 p-6 bg-background flex items-center justify-center">
          <h1>sadfasdf</h1>
          {selectedScenario && (
            <SimulationDiagram
              nodes={diagramNodes}
              links={diagramLinks}
              messages={selectedScenario.messages}
              currentMessageIndex={currentMessageIndex}
              onMessageChange={setCurrentMessageIndex}
            />
          )}
        </section>

        {/* Bottom Panel */}
        <footer className="h-40 border-t border-border p-6 bg-card flex flex-col justify-center">
          {currentMessage ? (
            <>
              <h2 className="text-lg font-semibold mb-2">{currentMessage.sender}</h2>
              <h3 className="text-xl font-bold mb-1">{currentMessage.label}</h3>
              <p className="text-muted-foreground text-sm">{currentMessage.description}</p>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">Select a scenario to view message details.</p>
          )}
        </footer>
      </main>
    </div>
  )
}
