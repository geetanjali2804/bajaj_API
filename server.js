const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Identity credentials from environment or default fallbacks
const USER_ID = process.env.USER_ID || "john_doe_17091999";
const EMAIL_ID = process.env.EMAIL_ID || "john.doe@college.edu";
const ROLL_NUMBER = process.env.ROLL_NUMBER || "21CS1001";

app.post('/bfhl', (req, res) => {
  try {
    const { data } = req.body;
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: "Invalid request payload. 'data' is required and must be an array." });
    }

    const invalid_entries = [];
    const duplicate_edges = [];
    const seenEdges = new Set();
    const activeEdges = []; // array of { u, v, str }
    const parents = {}; // child -> parent
    const allNodes = new Set();

    // Process each entry in the input data
    for (const rawEntry of data) {
      if (typeof rawEntry !== 'string') {
        invalid_entries.push(String(rawEntry));
        continue;
      }
      
      const entry = rawEntry.trim();
      
      // Valid pattern: X->Y where X and Y are uppercase letters
      const match = entry.match(/^([A-Z])->([A-Z])$/);
      if (!match) {
        invalid_entries.push(entry);
        continue;
      }

      const u = match[1];
      const v = match[2];

      // Self-loops are treated as invalid
      if (u === v) {
        invalid_entries.push(entry);
        continue;
      }

      const edgeKey = `${u}->${v}`;
      if (seenEdges.has(edgeKey)) {
        if (!duplicate_edges.includes(edgeKey)) {
          duplicate_edges.push(edgeKey);
        }
        continue;
      }
      seenEdges.add(edgeKey);

      // Diamond / multi-parent case: 
      // First encountered parent edge wins, subsequent parent edges for that child are silently discarded.
      if (parents[v] !== undefined) {
        continue;
      }

      // Add to active edges
      parents[v] = u;
      activeEdges.push({ u, v, str: edgeKey });
      allNodes.add(u);
      allNodes.add(v);
    }

    // Find Weakly Connected Components (WCC)
    // Build undirected adjacency list for WCC discovery
    const undirectedAdj = {};
    for (const node of allNodes) {
      undirectedAdj[node] = new Set();
    }
    for (const { u, v } of activeEdges) {
      undirectedAdj[u].add(v);
      undirectedAdj[v].add(u);
    }

    const visited = new Set();
    const components = [];

    for (const node of allNodes) {
      if (!visited.has(node)) {
        const comp = [];
        const queue = [node];
        visited.add(node);
        while (queue.length > 0) {
          const curr = queue.shift();
          comp.push(curr);
          for (const neighbor of undirectedAdj[curr]) {
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              queue.push(neighbor);
            }
          }
        }
        components.push(comp);
      }
    }

    // Build directed adjacency list for building trees
    const activeAdj = {};
    for (const node of allNodes) {
      activeAdj[node] = [];
    }
    for (const { u, v } of activeEdges) {
      activeAdj[u].push(v);
    }

    // Sort adjacency lists alphabetically to ensure deterministic tree output
    for (const node in activeAdj) {
      activeAdj[node].sort();
    }

    const hierarchies = [];
    let total_trees = 0;
    let total_cycles = 0;
    let maxDepth = -1;
    let largest_tree_root = "";

    // Process each component
    for (const comp of components) {
      // Roots are nodes in this component with in-degree 0 (no parents)
      const roots = comp.filter(node => parents[node] === undefined);

      if (roots.length === 0) {
        // Pure cycle
        // Use the lexicographically smallest node in the component as the root
        comp.sort();
        const root = comp[0];
        
        hierarchies.push({
          root,
          tree: {},
          has_cycle: true
        });
        total_cycles++;
      } else {
        // Tree component
        roots.sort();
        const root = roots[0];

        // Build nested tree structure
        const buildTree = (node) => {
          const treeObj = {};
          const children = activeAdj[node] || [];
          for (const child of children) {
            treeObj[child] = buildTree(child);
          }
          return treeObj;
        };

        // Calculate depth (number of nodes on longest path)
        const getDepth = (node) => {
          const children = activeAdj[node] || [];
          if (children.length === 0) {
            return 1;
          }
          let maxChildDepth = 0;
          for (const child of children) {
            maxChildDepth = Math.max(maxChildDepth, getDepth(child));
          }
          return 1 + maxChildDepth;
        };

        const depth = getDepth(root);
        const treeStructure = {
          [root]: buildTree(root)
        };

        hierarchies.push({
          root,
          tree: treeStructure,
          depth
        });
        total_trees++;

        // Track largest tree root with lexicographical tiebreaker
        if (depth > maxDepth) {
          maxDepth = depth;
          largest_tree_root = root;
        } else if (depth === maxDepth) {
          if (!largest_tree_root || root < largest_tree_root) {
            largest_tree_root = root;
          }
        }
      }
    }

    // Sort the hierarchies array alphabetically by root name
    hierarchies.sort((a, b) => a.root.localeCompare(b.root));

    res.json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: ROLL_NUMBER,
      hierarchies,
      invalid_entries,
      duplicate_edges,
      summary: {
        total_trees,
        total_cycles,
        largest_tree_root: total_trees > 0 ? largest_tree_root : ""
      }
    });

  } catch (err) {
    console.error("Error processing request:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});

module.exports = app;
