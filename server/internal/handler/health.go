package handler

import (
	"context"
	"database/sql"
	"net/http"
	"sync"
	"sync/atomic"
	"time"

	"github.com/redis/go-redis/v9"

	"shanhe/server/internal/httpapi"
)

type Health struct {
	db        *sql.DB
	rdb       *redis.Client
	version   string
	startedAt time.Time
	draining  atomic.Bool
}

func NewHealth(db *sql.DB, rdb *redis.Client, version string) *Health {
	return &Health{
		db:        db,
		rdb:       rdb,
		version:   version,
		startedAt: time.Now(),
	}
}

// SetDraining 在收到 SIGTERM 后立刻置位，让 /readyz 先摘流，再等待在途请求结束。
func (h *Health) SetDraining(v bool) {
	h.draining.Store(v)
}

type dependencyCheck struct {
	Status    string `json:"status"`
	LatencyMS int64  `json:"latencyMs"`
	Error     string `json:"error,omitempty"`
}

func (h *Health) Live(w http.ResponseWriter, r *http.Request) {
	httpapi.OK(w, r, map[string]any{
		"status":        "ok",
		"service":       "shanhe-api",
		"version":       h.version,
		"uptimeSeconds": int64(time.Since(h.startedAt).Seconds()),
		"time":          time.Now().Format(time.RFC3339),
	})
}

func (h *Health) Ready(w http.ResponseWriter, r *http.Request) {
	if h.draining.Load() {
		httpapi.WriteJSON(w, r, http.StatusServiceUnavailable, httpapi.Envelope{
			Code:    httpapi.CodeDependencyUnavailable,
			Message: "draining",
			Data: map[string]any{
				"status":  "draining",
				"version": h.version,
				"time":    time.Now().Format(time.RFC3339),
			},
		})
		return
	}

	ctx, cancel := context.WithTimeout(r.Context(), 1500*time.Millisecond)
	defer cancel()

	checks := map[string]dependencyCheck{}
	var mu sync.Mutex
	var wg sync.WaitGroup

	wg.Add(1)
	go func() {
		defer wg.Done()
		start := time.Now()
		err := h.db.PingContext(ctx)
		c := dependencyCheck{Status: "ok", LatencyMS: time.Since(start).Milliseconds()}
		if err != nil {
			c.Status = "down"
			c.Error = err.Error()
		}
		mu.Lock()
		checks["mysql"] = c
		mu.Unlock()
	}()

	if h.rdb == nil {
		mu.Lock()
		checks["redis"] = dependencyCheck{Status: "disabled"}
		mu.Unlock()
	} else {
		wg.Add(1)
		go func() {
			defer wg.Done()
			start := time.Now()
			err := h.rdb.Ping(ctx).Err()
			c := dependencyCheck{Status: "ok", LatencyMS: time.Since(start).Milliseconds()}
			if err != nil {
				c.Status = "down"
				c.Error = err.Error()
			}
			mu.Lock()
			checks["redis"] = c
			mu.Unlock()
		}()
	}

	wg.Wait()

	status := "ready"
	httpStatus := http.StatusOK
	code := httpapi.CodeOK
	for _, c := range checks {
		if c.Status == "down" {
			status = "degraded"
			httpStatus = http.StatusServiceUnavailable
			code = httpapi.CodeDependencyUnavailable
			break
		}
	}

	httpapi.WriteJSON(w, r, httpStatus, httpapi.Envelope{
		Code:    code,
		Message: status,
		Data: map[string]any{
			"status":  status,
			"version": h.version,
			"checks":  checks,
			"time":    time.Now().Format(time.RFC3339),
		},
	})
}
