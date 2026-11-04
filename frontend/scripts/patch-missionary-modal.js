const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../app/dashboard/services/missionary-monthly-report/page.js');
let c = fs.readFileSync(filePath, 'utf8');

if (!c.includes('showRecordModal')) {
  c = c.replace(
    'const [viewMissionary, setViewMissionary] = useState(null);',
    `const [viewMissionary, setViewMissionary] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);`
  );
}

if (!c.includes('MissionaryViewDetails')) {
  c = c.replace(
    "import MissionaryDirectorySection from '../../../../components/management/MissionaryDirectorySection';",
    `import MissionaryDirectorySection from '../../../../components/management/MissionaryDirectorySection';
import MissionaryViewDetails from '../../../../components/management/MissionaryViewDetails';
import ManagementFormModal from '../../../../components/management/ManagementFormModal';
import adminStyles from '../../../../styles/admin.module.css';`
  );
}

c = c.replace(
  `    setPageView('record');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditMissionary = (m) => {
    loadMissionaryIntoForm(m);
    setPageView('record');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };`,
  `    setShowRecordModal(true);
  };

  const openEditMissionary = (m) => {
    loadMissionaryIntoForm(m);
    setShowRecordModal(true);
  };

  const closeRecordModal = () => {
    setShowRecordModal(false);
    cancelEditReport();
  };`
);

c = c.replace(
  `      await reloadMissionaries();
      if (editingMissionaryId) cancelEditReport();
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  };`,
  `      await reloadMissionaries();
      if (showRecordModal) {
        setShowRecordModal(false);
      }
      if (editingMissionaryId) cancelEditReport();
    } catch (err) {
      setMsg({ type: 'danger', text: err.response?.data?.message || 'Save failed' });
    } finally {
      setSaving(false);
    }
  };`
);

// Wrap record form card: show inline on record tab OR in modal
const formCardStart = `      <div className="card" style={{ padding: 18 }}>
        <div className="form-grid form-grid-2">`;

const formCardEnd = `        </div>
      </motionless>

      <motionless className="card" style={{ padding: 18, marginTop: 18 }}>`;

const formCardEndReal = `        </motionless>
      </motionless>

      <motionless className="card" style={{ padding: 18, marginTop: 18 }}>`.replace(/motionless/g, 'motionless');

// Find form section
const startIdx = c.indexOf(formCardStart);
const historyIdx = c.indexOf('History (Saved Monthly Reports)');
const endIdx = c.lastIndexOf('</motionless>', historyIdx);
const endIdx2 = c.lastIndexOf('</div>', historyIdx);

if (startIdx >= 0 && historyIdx > startIdx) {
  const beforeForm = c.slice(0, startIdx);
  const formInnerStart = startIdx + formCardStart.length;
  const formInnerEnd = c.indexOf('        </motionless>\n      </motionless>\n\n      <motionless className="card"', formInnerStart);
  const formInnerEnd2 = c.indexOf('        </div>\n      </motionless>\n\n      <div className="card"', formInnerStart);
  let formInnerEndFinal = formInnerEnd2;
  if (formInnerEnd > 0 && (formInnerEnd2 < 0 || formInnerEnd < formInnerEnd2)) formInnerEndFinal = formInnerEnd;

  if (formInnerEndFinal < 0) {
    formInnerEndFinal = c.indexOf('        </div>\n      </motionless>\n\n      <div className="card"', formInnerStart);
  }
  if (formInnerEndFinal < 0) {
    formInnerEndFinal = c.indexOf('        </div>\n      </motionless>\n\n      <div className="card"', formInnerStart);
  }

  // simpler: find between formCardStart and History card
  const historyCard = c.indexOf('<div className="card" style={{ padding: 18, marginTop: 18 }}>', startIdx);
  if (historyCard > startIdx) {
    const formBlock = c.slice(startIdx, historyCard);
    const formInner = formBlock.replace(formCardStart, '').replace(/^\s*<\/div>\s*<\/div>\s*$/m, '');

    const recordFormEl = `{recordFormInner}`;
    const newFormSection = `{pageView === 'record' && (
        <motionless className="card" style={{ padding: 18 }}>
          <motionless className="form-grid form-grid-2">${formInner}</motionless>
        </motionless>
      )}`;

    c = beforeForm + newFormSection.replace(/motionless/g, 'div') + c.slice(historyCard);

    // Add recordFormInner const before return - too hard via script

    console.log('form section replaced - manual recordFormInner needed');
  }
}

// Replace view modal
const viewStart = c.indexOf('{viewMissionary && (');
const viewEnd = c.indexOf('    </motionless>\n  );\n}', viewStart);
if (viewStart >= 0) {
  const viewReplacement = `{viewMissionary && (
        <MissionaryViewDetails
          missionary={viewMissionary}
          open={!!viewMissionary}
          onClose={() => setViewMissionary(null)}
          onEdit={openEditMissionary}
        />
      )}

      <ManagementFormModal
        open={showRecordModal}
        onClose={closeRecordModal}
        title={editingMissionaryId ? 'Edit Missionary' : 'Add New Missionary'}
        wide
        footer={
          <>
            <button type="button" className={adminStyles.btnCancel} onClick={closeRecordModal}>
              Cancel
            </button>
            <button type="button" className={adminStyles.btnSubmit} onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving…' : editingMissionaryId ? 'Update Record' : 'Save Record'}
            </button>
          </>
        }
      >
        RECORD_FORM_PLACEHOLDER
      </ManagementFormModal>`;

  // find closing of wrapper
  const oldView = c.slice(viewStart);
  const viewCloseIdx = oldView.indexOf('      )}\n    </motionless>');
  const viewCloseIdx2 = oldView.indexOf('      )}\n    </div>');
  const vc = viewCloseIdx2 >= 0 ? viewCloseIdx2 : viewCloseIdx;

  if (vc >= 0) {
    c = c.slice(0, viewStart) + viewReplacement + c.slice(viewStart + vc + '      )}\n    </div>'.length);
  }
}

fs.writeFileSync(filePath, c);
console.log('missionary patch done - verify RECORD_FORM_PLACEHOLDER');
