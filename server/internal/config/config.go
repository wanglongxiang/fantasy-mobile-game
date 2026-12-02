package config

import (
	"log/slog"
	"os"
	"strconv"
	"strings"
	"time"
)

// Config 全部来自环境变量，compose 与 ctl 共用同一套键。
type Config struct {
	HTTPAddr         string
	DBDSN            string
	DBMaxOpenConns   int
	DBMaxIdleConns   int
	RedisAddr        string
	RedisPassword    string
	RedisDB          int
	JWTSecret        string
	AccessTokenTTL   time.Duration
	RefreshTokenTTL  time.Duration
	ShutdownTimeout  time.Duration
	DrainDelay       time.Duration
	MaxSnapshotBytes int
	RankSeason       string
	LogLevel         slog.Level
}

func Load() Config {
	return Config{
		HTTPAddr:         envString("HTTP_ADDR", ":8080"),
		DBDSN:            envString("DB_DSN", "shanhe:shanhe_dev@tcp(127.0.0.1:3306)/shanhe?parseTime=true&charset=utf8mb4&loc=Local"),
		DBMaxOpenConns:   envInt("DB_MAX_OPEN_CONNS", 20),
		DBMaxIdleConns:   envInt("DB_MAX_IDLE_CONNS", 10),
		RedisAddr:        envString("REDIS_ADDR", ""),
		RedisPassword:    envString("REDIS_PASSWORD", ""),
		RedisDB:          envInt("REDIS_DB", 0),
		JWTSecret:        envString("JWT_SECRET", "dev-only-change-this-32-byte-secret!!"),
		AccessTokenTTL:   envDuration("ACCESS_TOKEN_TTL", 30*time.Minute),
		RefreshTokenTTL:  envDuration("REFRESH_TOKEN_TTL", 720*time.Hour),
		ShutdownTimeout:  envDuration("SHUTDOWN_TIMEOUT", 15*time.Second),
		DrainDelay:       envDuration("DRAIN_DELAY", 2*time.Second),
		MaxSnapshotBytes: envInt("MAX_SNAPSHOT_BYTES", 262144),
		RankSeason:       envString("RANK_SEASON", "S1"),
		LogLevel:         parseLogLevel(envString("LOG_LEVEL", "info")),
	}
}

func envString(key, def string) string {
	if v, ok := os.LookupEnv(key); ok {
		return v
	}
	return def
}

func envInt(key string, def int) int {
	v, err := strconv.Atoi(strings.TrimSpace(envString(key, "")))
	if err != nil {
		return def
	}
	return v
}

func envDuration(key string, def time.Duration) time.Duration {
	v, err := time.ParseDuration(strings.TrimSpace(envString(key, "")))
	if err != nil {
		return def
	}
	return v
}

func parseLogLevel(v string) slog.Level {
	switch strings.ToLower(strings.TrimSpace(v)) {
	case "debug":
		return slog.LevelDebug
	case "warn", "warning":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	default:
		return slog.LevelInfo
	}
}
