const http = require('http');

// Helper to make POST request using Node's built-in http module
function postJSON(path, payload) {
  return new Promise((resolve, reject) => {
    const dataString = JSON.stringify(payload);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': dataString.length
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: JSON.parse(body)
          });
        } catch (e) {
          reject(new Error(`Failed to parse response JSON: ${body}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(dataString);
    req.end();
  });
}

async function runTests() {
  console.log("=== STARTING INTEGRATION TESTS ===");

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // Test Case 1: PDF Example
    console.log("\nRunning Test Case 1: PDF Example...");
    const tc1Payload = {
      data: [
        "A->B", "A->C", "B->D", "C->E", "E->F",
        "X->Y", "Y->Z", "Z->X",
        "P->Q", "Q->R",
        "G->H", "G->H", "G->I",
        "hello", "1->2", "A->"
      ]
    };
    
    const res1 = await postJSON('/bfhl', tc1Payload);
    assert(res1.statusCode === 200, "Status code should be 200");
    
    const d1 = res1.data;
    assert(d1.user_id === "geetanjali_28082004", "User ID matches config");
    assert(d1.email_id === "geetanjali0421.be23@chitkara.edu.in", "Email ID matches config");
    assert(d1.college_roll_number === "2310990421", "Roll number matches config");
    
    // Check summary
    assert(d1.summary.total_trees === 3, "Total trees should be 3");
    assert(d1.summary.total_cycles === 1, "Total cycles should be 1");
    assert(d1.summary.largest_tree_root === "A", "Largest tree root should be A");

    // Check invalid entries
    assert(
      d1.invalid_entries.includes("hello") && 
      d1.invalid_entries.includes("1->2") && 
      d1.invalid_entries.includes("A->"),
      "Invalid entries list matches expected values"
    );

    // Check duplicate edges
    assert(d1.duplicate_edges.includes("G->H"), "Duplicate edges contains G->H");

    // Check hierarchies
    assert(d1.hierarchies.length === 4, "Should return 4 hierarchies in total");
    
    const treeA = d1.hierarchies.find(h => h.root === "A");
    assert(treeA && treeA.depth === 4 && !treeA.has_cycle, "Tree A depth is 4");
    
    const treeX = d1.hierarchies.find(h => h.root === "X");
    assert(treeX && treeX.has_cycle && Object.keys(treeX.tree).length === 0, "Tree X is a cycle");

    const treeP = d1.hierarchies.find(h => h.root === "P");
    assert(treeP && treeP.depth === 3, "Tree P depth is 3");

    const treeG = d1.hierarchies.find(h => h.root === "G");
    assert(treeG && treeG.depth === 2, "Tree G depth is 2");


    // Test Case 2: Multi-Parent Diamond Case & Self-Loop
    console.log("\nRunning Test Case 2: Diamond & Self-Loop Resolution...");
    const tc2Payload = {
      data: ["A->B", "C->B", "D->D"]
    };
    const res2 = await postJSON('/bfhl', tc2Payload);
    assert(res2.statusCode === 200, "Status code should be 200");
    const d2 = res2.data;
    assert(d2.invalid_entries.includes("D->D"), "Self loop D->D is invalid");
    assert(d2.hierarchies.length === 1, "Only 1 hierarchy should exist (A->B, C->B is discarded)");
    assert(d2.hierarchies[0].root === "A", "Root should be A");
    assert(d2.hierarchies[0].tree.A.B !== undefined, "A has child B");


    // Test Case 3: Empty Input & Non-array Input
    console.log("\nRunning Test Case 3: Boundary Inputs...");
    const res3a = await postJSON('/bfhl', { data: [] });
    assert(res3a.statusCode === 200 && res3a.data.hierarchies.length === 0, "Empty array returns empty hierarchies");

    const res3b = await postJSON('/bfhl', { data: "not-an-array" });
    assert(res3b.statusCode === 400, "Non-array returns 400 Bad Request");


    // Final summary
    console.log(`\n=== TEST SUITE COMPLETED ===`);
    console.log(`Passed: ${passed}/${passed + failed}`);
    if (failed > 0) {
      console.error(`Failed: ${failed}`);
      process.exit(1);
    } else {
      console.log("All tests passed successfully!");
      process.exit(0);
    }

  } catch (err) {
    console.error("Test execution encountered an error:", err);
    process.exit(1);
  }
}

// Introduce a slight delay to ensure server is fully ready
setTimeout(runTests, 1000);
