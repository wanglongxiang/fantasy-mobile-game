package httpapi

import (
	"encoding/json"
	"net/http"
)

// Envelope 是全站统一响应格式，前端 core/api.js 按 code 分发。
type Envelope struct {
	Code      string `json:"code"`
	Message   string `json:"message"`
	RequestID string `json:"requestId,omitempty"`
	Data      any    `json:"data,omitempty"`
}

const (
	CodeOK                    = "OK"
	CodeValidationFailed      = "VALIDATION_FAILED"
	CodeUnauthorized          = "UNAUTHORIZED"
	CodeTokenExpired          = "TOKEN_EXPIRED"
	CodeForbidden             = "FORBIDDEN"
	CodeNotFound              = "NOT_FOUND"
	CodeConflict              = "CONFLICT"
	CodeVersionConflict       = "VERSION_CONFLICT"
	CodeIdempotencyConflict   = "IDEMPOTENCY_CONFLICT"
	CodeRateLimited           = "RATE_LIMITED"
	CodeDependencyUnavailable = "DEPENDENCY_UNAVAILABLE"
	CodeInternal              = "INTERNAL"
)

func WriteJSON(w http.ResponseWriter, r *http.Request, status int, body Envelope) {
	body.RequestID = RequestIDFrom(r.Context())
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func OK(w http.ResponseWriter, r *http.Request, data any) {
	WriteJSON(w, r, http.StatusOK, Envelope{Code: CodeOK, Message: "ok", Data: data})
}

func Fail(w http.ResponseWriter, r *http.Request, status int, code, message string) {
	WriteJSON(w, r, status, Envelope{Code: code, Message: message})
}
