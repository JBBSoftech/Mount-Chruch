"use client";
import { useState } from "react";

export default function BibleApiFetcher({ onVerseSelect, onClose }) {
  const [verseInput, setVerseInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [verses, setVerses] = useState([]);
  const [error, setError] = useState("");
  const [selectedVerses, setSelectedVerses] = useState([]);

  const fetchVerses = async () => {
    const reference = verseInput.trim();

    if (!reference) {
      setError("Please enter a verse reference (e.g., John 3:16)");
      return;
    }

    // Require at least a book name and chapter number.
    if (!/\d/.test(reference)) {
      setError(
        "Please enter a chapter or verse reference (e.g., John 3 or John 3:16)",
      );
      return;
    }

    setLoading(true);
    setError("");
    setVerses([]);
    setSelectedVerses([]);

    try {
      const formattedVerse = encodeURIComponent(reference);
      const response = await fetch(`https://bible-api.com/${formattedVerse}`);

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "Bible reference not found. Check the book, chapter and verse."
            : `Bible API request failed (${response.status}).`,
        );
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      if (data.verses?.length > 0) {
        setVerses(data.verses);
      } else {
        setError("No verses found for this reference.");
      }
    } catch (err) {
      setError(err.message || "Failed to fetch verses.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerseToggle = (verse) => {
    setSelectedVerses((prev) => {
      const isSelected = prev.some(
        (v) =>
          v.book_name === verse.book_name &&
          v.chapter === verse.chapter &&
          v.verse === verse.verse,
      );
      if (isSelected) {
        return prev.filter(
          (v) =>
            !(
              v.book_name === verse.book_name &&
              v.chapter === verse.chapter &&
              v.verse === verse.verse
            ),
        );
      } else if (prev.length < 3) {
        return [...prev, verse];
      } else {
        setError("You can select up to 3 verses only");
        return prev;
      }
    });
    setError("");
  };

  const handleSelectAll = () => {
    if (verses.length === 0) return;
    const versesToSelect = verses.slice(0, 3);
    setSelectedVerses(versesToSelect);
    setError("");
  };

  const handleConfirmSelection = () => {
    if (selectedVerses.length === 0) {
      setError("Please select at least one verse");
      return;
    }

    // Sort verses by chapter and verse number
    const sortedVerses = [...selectedVerses].sort((a, b) => {
      if (a.chapter !== b.chapter) return a.chapter - b.chapter;
      return a.verse - b.verse;
    });

    // Combine selected verses into a single text
    const combinedText = sortedVerses
      .map(
        (verse) =>
          `${verse.book_name} ${verse.chapter}:${verse.verse} - ${verse.text}`,
      )
      .join("\n\n");

    onVerseSelect(combinedText);
    onClose();
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      fetchVerses();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <h3>📖 Fetch Bible Verses (Select up to 3)</h3>
          <button className="btn btn-outline btn-sm" onClick={onClose}>
            ✕ Close
          </button>
        </div>
        <div className="modal-body modal-body--form">
          <div className="form-group">
            <label>Enter Verse Reference</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                value={verseInput}
                onChange={(e) => setVerseInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="e.g., John 3:16-18, Psalm 23:1-3"
                style={{ flex: 1 }}
              />
              <button
                className="btn btn-primary"
                onClick={fetchVerses}
                disabled={loading}
              >
                {loading ? "Fetching..." : "Fetch"}
              </button>
            </div>
            <small
              style={{
                color: "var(--text-muted)",
                display: "block",
                marginTop: 4,
              }}
            >
              Examples: John 3:16-18, Psalm 23:1-3, Genesis 1:1-5, Romans
              8:28-30
            </small>
          </div>

          {error && (
            <div className="alert alert-danger" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}

          {verses.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <label>Select Verses ({selectedVerses.length}/3)</label>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleSelectAll}
                  disabled={
                    selectedVerses.length === verses.length ||
                    verses.length === 0
                  }
                >
                  Select All
                </button>
              </div>
              <div
                style={{
                  maxHeight: "300px",
                  overflowY: "auto",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-sm)",
                  marginTop: 8,
                }}
              >
                {verses.map((verse, index) => {
                  const isSelected = selectedVerses.some(
                    (v) =>
                      v.book_name === verse.book_name &&
                      v.chapter === verse.chapter &&
                      v.verse === verse.verse,
                  );
                  return (
                    <div
                      key={index}
                      onClick={() => handleVerseToggle(verse)}
                      style={{
                        padding: "12px 16px",
                        borderBottom:
                          index < verses.length - 1
                            ? "1px solid var(--border)"
                            : "none",
                        cursor: "pointer",
                        transition: "background-color 0.2s",
                        backgroundColor: isSelected
                          ? "var(--surface)"
                          : "transparent",
                        display: "flex",
                        gap: 12,
                        alignItems: "flex-start",
                      }}
                      onMouseEnter={(e) =>
                        !isSelected &&
                        (e.currentTarget.style.backgroundColor =
                          "var(--surface)")
                      }
                      onMouseLeave={(e) =>
                        !isSelected &&
                        (e.currentTarget.style.backgroundColor = "transparent")
                      }
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        style={{ marginTop: 4 }}
                      />
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            fontWeight: "bold",
                            color: "var(--primary)",
                            marginBottom: 4,
                          }}
                        >
                          {verse.book_name} {verse.chapter}:{verse.verse}
                        </div>
                        <div style={{ color: "var(--text)", lineHeight: 1.5 }}>
                          {verse.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          {selectedVerses.length > 0 && (
            <button
              className="btn btn-primary"
              onClick={handleConfirmSelection}
            >
              Add {selectedVerses.length} Verse
              {selectedVerses.length > 1 ? "s" : ""}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
