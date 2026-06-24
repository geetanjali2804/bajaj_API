document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const nodeInput = document.getElementById('node-input');
  const submitBtn = document.getElementById('submit-btn');
  const btnSpinner = document.getElementById('btn-spinner');
  const loadExampleBtn = document.getElementById('load-example-btn');
  const errorMessage = document.getElementById('error-message');
  const errorText = errorMessage.querySelector('.error-text');
  
  const emptyState = document.getElementById('empty-state');
  const visualTab = document.getElementById('visual-tab');
  const listsTab = document.getElementById('lists-tab');
  const jsonTab = document.getElementById('json-tab');
  
  const statTrees = document.getElementById('stat-trees');
  const statCycles = document.getElementById('stat-cycles');
  const statLargest = document.getElementById('stat-largest');
  
  const treeContainer = document.getElementById('tree-container');
  const invalidEntriesContainer = document.getElementById('invalid-entries-container');
  const duplicateEdgesContainer = document.getElementById('duplicate-edges-container');
  const jsonContainer = document.getElementById('json-container');
  const copyJsonBtn = document.getElementById('copy-json-btn');
  const devCredentials = document.getElementById('dev-credentials');
  
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  let currentResponseData = null;

  // Example dataset from PDF
  const EXAMPLE_INPUT = "A->B, A->C, B->D, C->E, E->F, X->Y, Y->Z, Z->X, P->Q, Q->R, G->H, G->H, G->I, hello, 1->2, A->";

  // Tab switching
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      
      // Toggle button active class
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Toggle pane active class and display
      tabPanes.forEach(pane => {
        if (pane.id === targetTab) {
          pane.classList.add('active');
          pane.style.display = 'flex';
        } else {
          pane.classList.remove('active');
          pane.style.display = 'none';
        }
      });
    });
  });

  // Load example
  loadExampleBtn.addEventListener('click', () => {
    nodeInput.value = EXAMPLE_INPUT;
    errorMessage.style.display = 'none';
  });

  // Copy JSON to clipboard
  copyJsonBtn.addEventListener('click', () => {
    if (!currentResponseData) return;
    const jsonStr = JSON.stringify(currentResponseData, null, 2);
    navigator.clipboard.writeText(jsonStr)
      .then(() => {
        const originalText = copyJsonBtn.textContent;
        copyJsonBtn.textContent = 'Copied!';
        copyJsonBtn.style.backgroundColor = '#10b981';
        copyJsonBtn.style.borderColor = '#34d399';
        setTimeout(() => {
          copyJsonBtn.textContent = originalText;
          copyJsonBtn.style.backgroundColor = '';
          copyJsonBtn.style.borderColor = '';
        }, 2000);
      })
      .catch(err => {
        console.error('Failed to copy text: ', err);
      });
  });

  // Process and Submit
  submitBtn.addEventListener('click', async () => {
    errorMessage.style.display = 'none';
    const rawInput = nodeInput.value;
    
    // Parse input
    // Split by commas, trim whitespace, and clean
    const parsedData = rawInput
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);

    if (parsedData.length === 0) {
      showError("Please enter at least one node edge input.");
      return;
    }

    // Set loading state
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      const response = await fetch('/bfhl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ data: parsedData })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `Server returned status ${response.status}`);
      }

      const resData = await response.json();
      currentResponseData = resData;

      // Update UI with results
      renderResults(resData);

    } catch (err) {
      console.error(err);
      showError(err.message || "Failed to process request. Please ensure the server is running.");
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  });

  function showError(msg) {
    errorText.textContent = msg;
    errorMessage.style.display = 'flex';
  }

  function renderResults(data) {
    // Hide empty state and show visual tab contents
    emptyState.style.display = 'none';
    
    // Set tabs to default (Visual Tree)
    tabBtns.forEach(b => b.classList.remove('active'));
    document.getElementById('tab-visual').classList.add('active');
    
    tabPanes.forEach(pane => {
      if (pane.id === 'visual-tab') {
        pane.classList.add('active');
        pane.style.display = 'flex';
      } else {
        pane.classList.remove('active');
        pane.style.display = 'none';
      }
    });

    // 1. Statistics Cards
    statTrees.textContent = data.summary.total_trees;
    statCycles.textContent = data.summary.total_cycles;
    statLargest.textContent = data.summary.largest_tree_root || 'None';

    // 2. Render Hierarchies Tree View
    treeContainer.innerHTML = '';
    
    if (data.hierarchies.length === 0) {
      treeContainer.innerHTML = '<div class="no-data-msg">No active hierarchies to render.</div>';
    } else {
      data.hierarchies.forEach(h => {
        const groupEl = document.createElement('div');
        groupEl.className = 'visual-tree-group';

        const headerEl = document.createElement('div');
        headerEl.className = 'tree-group-header';

        const isCycle = !!h.has_cycle;
        const badgeClass = isCycle ? 'badge-cycle' : 'badge-tree';
        const badgeLabel = isCycle ? 'Cycle' : 'Tree';
        
        headerEl.innerHTML = `
          <span class="group-type-badge ${badgeClass}">${badgeLabel}</span>
          <span class="group-title">Root Node: <strong>${h.root}</strong></span>
          ${!isCycle ? `<span class="group-depth">(Depth: ${h.depth})</span>` : ''}
        `;
        groupEl.appendChild(headerEl);

        const contentEl = document.createElement('div');
        contentEl.className = 'tree-group-body';

        if (isCycle) {
          contentEl.innerHTML = `
            <p class="instructions" style="color: var(--error-color); margin-left: 0.5rem;">
              ⚠️ Cyclic dependency detected within this group. Nested tree view is omitted.
            </p>
          `;
        } else {
          // Render recursive tree
          const rootObj = h.tree[h.root];
          const ulEl = document.createElement('ul');
          ulEl.className = 'tree-visual-root';
          ulEl.innerHTML = renderTreeLevel(h.root, rootObj);
          contentEl.appendChild(ulEl);
        }

        groupEl.appendChild(contentEl);
        treeContainer.appendChild(groupEl);
      });
    }

    // 3. Render Details lists (Invalid and Duplicate badges)
    invalidEntriesContainer.innerHTML = '';
    if (data.invalid_entries.length === 0) {
      invalidEntriesContainer.innerHTML = '<li class="no-data-msg">No invalid entries detected.</li>';
    } else {
      data.invalid_entries.forEach(entry => {
        const li = document.createElement('li');
        li.className = 'badge-item badge-red';
        li.textContent = entry === "" ? '""' : entry;
        invalidEntriesContainer.appendChild(li);
      });
    }

    duplicateEdgesContainer.innerHTML = '';
    if (data.duplicate_edges.length === 0) {
      duplicateEdgesContainer.innerHTML = '<li class="no-data-msg">No duplicate edges detected.</li>';
    } else {
      data.duplicate_edges.forEach(edge => {
        const li = document.createElement('li');
        li.className = 'badge-item badge-orange';
        li.textContent = edge;
        duplicateEdgesContainer.appendChild(li);
      });
    }

    // 4. Raw JSON
    jsonContainer.textContent = JSON.stringify(data, null, 2);

    // 5. Developer credentials in footer
    devCredentials.innerHTML = `
      <span class="dev-badge">User: ${data.user_id}</span>
      <span class="dev-badge">Email: ${data.email_id}</span>
      <span class="dev-badge">Roll: ${data.college_roll_number}</span>
    `;
  }

  // Recursive tree rendering helper
  function renderTreeLevel(nodeName, childrenObj) {
    const childKeys = Object.keys(childrenObj || {});
    let html = `<li class="tree-visual-node">`;
    html += `<span class="tree-visual-node-content">${nodeName}</span>`;
    
    if (childKeys.length > 0) {
      html += `<ul class="tree-visual-children">`;
      childKeys.forEach(childKey => {
        html += renderTreeLevel(childKey, childrenObj[childKey]);
      });
      html += `</ul>`;
    }
    
    html += `</li>`;
    return html;
  }
});
