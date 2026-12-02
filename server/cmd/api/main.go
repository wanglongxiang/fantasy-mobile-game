package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"shanhe/server/internal/config"
	"shanhe/server/internal/handler"
	"shanhe/server/internal/httpapi"
	"shanhe/server/internal/platform"
)

var version = "dev"

func main() {
	cfg := config.Load()
	log := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: cfg.LogLevel}))

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	db, err := platform.OpenMySQL(ctx, cfg.DBDSN, cfg.DBMaxOpenConns, cfg.DBMaxIdleConns)
	if err != nil {
		log.Error("mysql_init_failed", "error", err)
		os.Exit(1)
	}
	defer db.Close()

	rdb, err := platform.OpenRedis(cfg.RedisAddr, cfg.RedisPassword, cfg.RedisDB)
	if err != nil {
		log.Error("redis_init_failed", "error", err)
		os.Exit(1)
	}
	if rdb != nil {
		defer rdb.Close()
	}

	health := handler.NewHealth(db, rdb, version)
	srv := &http.Server{
		Addr:              cfg.HTTPAddr,
		Handler:           httpapi.NewRouter(http.HandlerFunc(health.Live), http.HandlerFunc(health.Ready), log),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		log.Info("api_listening", "addr", cfg.HTTPAddr, "redis_enabled", rdb != nil, "version", version)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Error("api_listen_failed", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	log.Info("shutdown_signal_received", "drain_delay", cfg.DrainDelay.String())

	// 先摘流：/readyz 返回 503，/healthz 仍为 200。
	health.SetDraining(true)
	time.Sleep(cfg.DrainDelay)

	shutdownCtx, cancel := context.WithTimeout(context.Background(), cfg.ShutdownTimeout)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Error("graceful_shutdown_failed", "error", err)
	} else {
		log.Info("graceful_shutdown_complete")
	}
}
