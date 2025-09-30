"use client"

import type React from "react"
import { useRef, useEffect, useState } from "react"
// import * as d3 from "d3" // Removed direct import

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

interface Message {
  id: string
  sender: string
  label: string
  description: string
  path: string // e.g., 'agent-to-mock:lookup'
  direction: "forward" | "backward"
}

interface SimulationDiagramProps {
  nodes: Node[]
  links: Link[]
  messages: Message[]
  currentMessageIndex: number
  onMessageChange: (index: number) => void
}

const SimulationDiagram: React.FC<SimulationDiagramProps> = ({
  nodes: propNodes,
  links: propLinks,
  messages,
  currentMessageIndex,
  onMessageChange,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [d3, setD3] = useState<typeof import("d3") | null>(null) // State to hold dynamically imported d3

  const linksRef = useRef<d3.Selection<SVGPathElement, Link, SVGGElement, unknown> | null>(null)

  useEffect(() => {
    import("d3").then(setD3)
  }, [])

  useEffect(() => {
    if (!containerRef.current || !d3) return // Ensure d3 is loaded

    const width = containerRef.current.clientWidth
    const height = containerRef.current.clientHeight

    d3.select(svgRef.current).selectAll("*").remove() // Clear previous render

    const svg = d3
      .select(svgRef.current)
      .attr("width", width)
      .attr("height", height)
      .attr("viewBox", `0 0 ${width} ${height}`)

    // Define arrow markers
    svg
      .append("defs")
      .append("marker")
      .attr("id", "arrowhead")
      .attr("viewBox", "-0 -5 10 10")
      .attr("refX", 8)
      .attr("refY", 0)
      .attr("orient", "auto")
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("xoverflow", "visible")
      .append("svg:path")
      .attr("d", "M 0,-5 L 10,0 L 0,5")
      .attr("fill", "white")
      .style("stroke", "none")

    const nodes = propNodes.filter((d) => d.type !== "cluster")
    const clusters = propNodes.filter((d) => d.type === "cluster")

    // Manually position nodes for now
    nodes.forEach((node) => {
      switch (node.id) {
        case "turn-taker-brain":
          node.x = width * 0.2
          node.y = height * 0.4
          node.radius = 40
          break
        case "simulated-user":
          node.x = width * 0.35
          node.y = height * 0.5
          node.width = 120
          node.height = 60
          break
        case "mock-lookup-transactions":
          node.x = width * 0.12
          node.y = height * 0.2
          node.width = 160
          node.height = 40
          break
        case "mock-freeze-card":
          node.x = width * 0.25
          node.y = height * 0.2
          node.width = 160
          node.height = 40
          break
        case "mock-file-fraud-claim":
          node.x = width * 0.38
          node.y = height * 0.2
          node.width = 160
          node.height = 40
          break

        case "agent-reasoning-loop":
          node.x = width * 0.75
          node.y = height * 0.4
          node.width = 180
          node.height = 80
          break
        case "lookup-transactions":
          node.x = width * 0.7
          node.y = height * 0.2
          node.width = 160
          node.height = 40
          break
        case "freeze-card":
          node.x = width * 0.85
          node.y = height * 0.2
          node.width = 160
          node.height = 40
          break
        case "file-fraud-claim":
          node.x = width * 0.7
          node.y = height * 0.6
          node.width = 160
          node.height = 40
          break
      }
    })

    // Position clusters
    clusters.forEach((cluster) => {
      if (cluster.id === "simulation-env") {
        cluster.x = width * 0.25
        cluster.y = height * 0.35
        cluster.width = width * 0.4
        cluster.height = height * 0.6
      } else if (cluster.id === "agent-under-training") {
        cluster.x = width * 0.75
        cluster.y = height * 0.35
        cluster.width = width * 0.4
        cluster.height = height * 0.6
      }
    })

    // Draw clusters
    svg
      .selectAll(".cluster")
      .data(clusters)
      .enter()
      .append("rect")
      .attr("class", "cluster")
      .attr("x", (d) => (d.x || 0) - (d.width || 0) / 2)
      .attr("y", (d) => (d.y || 0) - (d.height || 0) / 2)
      .attr("width", (d) => d.width || 0)
      .attr("height", (d) => d.height || 0)
      .attr("rx", 12)
      .attr("ry", 12)
      .attr("fill", "none")
      .attr("stroke", "white")
      .attr("stroke-width", 1)

    svg
      .selectAll(".cluster-label")
      .data(clusters)
      .enter()
      .append("text")
      .attr("class", "cluster-label")
      .attr("x", (d) => (d.x || 0) - (d.width || 0) / 2 + 10)
      .attr("y", (d) => (d.y || 0) + (d.height || 0) / 2 - 10)
      .attr("fill", "white")
      .attr("font-size", 12)
      .text((d) => d.label)

    // Draw links
    const linkPath = (d: Link) => {
      const sourceNode = nodes.find((n) => n.id === d.source)
      const targetNode = nodes.find((n) => n.id === d.target)

      if (!sourceNode || !targetNode) return ""

      const sx = sourceNode.x || 0
      const sy = sourceNode.y || 0
      const tx = targetNode.x || 0
      const ty = targetNode.y || 0

      // Simple straight line for now, will improve with proper edge routing
      return `M${sx},${sy}L${tx},${ty}`
    }

    linksRef.current = svg
      .selectAll(".link")
      .data(propLinks)
      .enter()
      .append("path")
      .attr("class", "link")
      .attr("d", linkPath)
      .attr("stroke", "white")
      .attr("stroke-width", 1)
      .attr("fill", "none")
      .attr("marker-end", "url(#arrowhead)")

    // Draw nodes
    svg
      .selectAll(".node-rect")
      .data(nodes.filter((d) => d.type !== "brain"))
      .enter()
      .append("rect")
      .attr("class", "node-rect")
      .attr("x", (d) => (d.x || 0) - (d.width || 0) / 2)
      .attr("y", (d) => (d.y || 0) - (d.height || 0) / 2)
      .attr("width", (d) => d.width || 0)
      .attr("height", (d) => d.height || 0)
      .attr("rx", 8)
      .attr("ry", 8)
      .attr("fill", "none")
      .attr("stroke", "white")
      .attr("stroke-width", 1)

    svg
      .selectAll(".node-circle")
      .data(nodes.filter((d) => d.type === "brain"))
      .enter()
      .append("circle")
      .attr("class", "node-circle")
      .attr("cx", (d) => d.x || 0)
      .attr("cy", (d) => d.y || 0)
      .attr("r", (d) => d.radius || 0)
      .attr("fill", "none")
      .attr("stroke", "white")
      .attr("stroke-width", 1)

    svg
      .selectAll(".node-label")
      .data(nodes)
      .enter()
      .append("text")
      .attr("class", "node-label")
      .attr("x", (d) => d.x || 0)
      .attr("y", (d) => d.y || 0)
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "middle")
      .attr("fill", "white")
      .attr("font-size", 12)
      .text((d) => d.label)
      
      
  }, [propNodes, propLinks, d3]) // Add d3 to dependency array

  useEffect(() => {
    if (linksRef.current && messages.length > 0) {
      linksRef.current.attr("stroke", "white").attr("stroke-width", 1) // Reset all links

      const activeMessage = messages[currentMessageIndex]
      if (activeMessage) {
        linksRef.current
          .filter((d) => d.id === activeMessage.path)
          .attr("stroke", "var(--primary)") // Highlight color
          .attr("stroke-width", 3)
      }
    }
  }, [currentMessageIndex, messages])

  return (
    <div ref={containerRef} className="w-full h-full">
      <svg ref={svgRef}></svg>
    </div>
  )
}

export default SimulationDiagram
