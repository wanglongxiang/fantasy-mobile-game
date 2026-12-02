package httpapi

import (
	"log/slog"
	"net/http"
)

// NewRouter 只依赖标准库的 http.Handler，避免与 handler 包形成循环引用。
func NewRouter(live, ready http.Handler, log *slog.Logger) http.Handler {
	mux := http.NewServeMux()

	mux.Handle("GET /healthz", live)
	mux.Handle("GET /readyz", ready)

	// 业务路由在后续迭代按域挂载到这里，统一走鉴权、限流与幂等中间件。
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		Fail(w, r, http.StatusNotFound, CodeNotFound, "route not found")
	})

	return Chain(mux, RequestID, AccessLog(log), Recover(log))
}
