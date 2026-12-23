using System;
using System.Collections.Generic;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Scaffold.Contexto;

public partial class CasinoobContext : DbContext
{
    public CasinoobContext()
    {
    }

    public CasinoobContext(DbContextOptions<CasinoobContext> options)
        : base(options)
    {
    }

    public virtual DbSet<JuegosSlot> JuegosSlot { get; set; }

    public virtual DbSet<MovimientosSaldo> MovimientosSaldo { get; set; }

    public virtual DbSet<RefreshTokens> RefreshTokens { get; set; }

    public virtual DbSet<Simbolos> Simbolos { get; set; }

    public virtual DbSet<Tiradas> Tiradas { get; set; }

    public virtual DbSet<UsuarioGirosGratis> UsuarioGirosGratis { get; set; }

    public virtual DbSet<Usuarios> Usuarios { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<JuegosSlot>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("juegos_slot_pkey");

            entity.ToTable("juegos_slot");

            entity.Property(e => e.Id)
                .HasMaxLength(30)
                .HasColumnName("id");
            entity.Property(e => e.Activo)
                .HasDefaultValue(true)
                .HasColumnName("activo");
            entity.Property(e => e.ApuestaMax)
                .HasPrecision(18, 2)
                .HasDefaultValue(50.00m)
                .HasColumnName("apuesta_max");
            entity.Property(e => e.ApuestaMin)
                .HasPrecision(18, 2)
                .HasDefaultValue(5.00m)
                .HasColumnName("apuesta_min");
            entity.Property(e => e.ColorAcento)
                .HasMaxLength(20)
                .HasColumnName("color_acento");
            entity.Property(e => e.Descripcion)
                .HasDefaultValueSql("''::text")
                .HasColumnName("descripcion");
            entity.Property(e => e.Icono)
                .HasMaxLength(20)
                .HasColumnName("icono");
            entity.Property(e => e.Nombre)
                .HasMaxLength(80)
                .HasColumnName("nombre");
            entity.Property(e => e.PasoApuesta)
                .HasPrecision(18, 2)
                .HasDefaultValue(5.00m)
                .HasColumnName("paso_apuesta");
            entity.Property(e => e.Reels).HasColumnName("reels");
            entity.Property(e => e.Rows).HasColumnName("rows");
            entity.Property(e => e.WinRate)
                .HasPrecision(5, 4)
                .HasDefaultValue(0.2500m)
                .HasColumnName("win_rate");
        });

        modelBuilder.Entity<MovimientosSaldo>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("movimientos_saldo_pkey");

            entity.ToTable("movimientos_saldo");

            entity.HasIndex(e => new { e.UsuarioId, e.FechaUtc }, "ix_movimientos_saldo_usuario_fecha").IsDescending(false, true);

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Descripcion)
                .HasMaxLength(255)
                .HasColumnName("descripcion");
            entity.Property(e => e.FechaUtc)
                .HasDefaultValueSql("now()")
                .HasColumnName("fecha_utc");
            entity.Property(e => e.Monto)
                .HasPrecision(18, 2)
                .HasColumnName("monto");
            entity.Property(e => e.SaldoAnterior)
                .HasPrecision(18, 2)
                .HasColumnName("saldo_anterior");
            entity.Property(e => e.SaldoPosterior)
                .HasPrecision(18, 2)
                .HasColumnName("saldo_posterior");
            entity.Property(e => e.Tipo)
                .HasMaxLength(30)
                .HasColumnName("tipo");
            entity.Property(e => e.TiradaId).HasColumnName("tirada_id");
            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");

            entity.HasOne(d => d.Tirada).WithMany(p => p.MovimientosSaldo)
                .HasForeignKey(d => d.TiradaId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_movimientos_tirada");

            entity.HasOne(d => d.Usuario).WithMany(p => p.MovimientosSaldo)
                .HasForeignKey(d => d.UsuarioId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_movimientos_usuario");
        });

        modelBuilder.Entity<RefreshTokens>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("refresh_tokens_pkey");

            entity.ToTable("refresh_tokens");

            entity.HasIndex(e => e.UsuarioId, "ix_refresh_tokens_usuario_id");

            entity.HasIndex(e => e.TokenHash, "uq_refresh_tokens_token_hash").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.CreadoEnUtc)
                .HasDefaultValueSql("now()")
                .HasColumnName("creado_en_utc");
            entity.Property(e => e.ExpiraEnUtc).HasColumnName("expira_en_utc");
            entity.Property(e => e.RevocadoEnUtc).HasColumnName("revocado_en_utc");
            entity.Property(e => e.TokenHash).HasColumnName("token_hash");
            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");

            entity.HasOne(d => d.Usuario).WithMany(p => p.RefreshTokens)
                .HasForeignKey(d => d.UsuarioId)
                .HasConstraintName("fk_refresh_tokens_usuario");
        });

        modelBuilder.Entity<Simbolos>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("simbolos_pkey");

            entity.ToTable("simbolos");

            entity.HasIndex(e => new { e.JuegoSlotId, e.Codigo }, "uq_simbolos_juego_cod").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Codigo)
                .HasMaxLength(30)
                .HasColumnName("codigo");
            entity.Property(e => e.Color)
                .HasMaxLength(20)
                .HasColumnName("color");
            entity.Property(e => e.EsScatter).HasColumnName("es_scatter");
            entity.Property(e => e.EsWild).HasColumnName("es_wild");
            entity.Property(e => e.Icono)
                .HasMaxLength(20)
                .HasColumnName("icono");
            entity.Property(e => e.JuegoSlotId)
                .HasMaxLength(30)
                .HasColumnName("juego_slot_id");
            entity.Property(e => e.Probabilidad)
                .HasPrecision(5, 4)
                .HasColumnName("probabilidad");
            entity.Property(e => e.Valor)
                .HasPrecision(18, 2)
                .HasColumnName("valor");

            entity.HasOne(d => d.JuegoSlot).WithMany(p => p.Simbolos)
                .HasForeignKey(d => d.JuegoSlotId)
                .HasConstraintName("fk_simbolos_juego_slot");
        });

        modelBuilder.Entity<Tiradas>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("tiradas_pkey");

            entity.ToTable("tiradas");

            entity.HasIndex(e => new { e.UsuarioId, e.FechaUtc }, "ix_tiradas_usuario_fecha").IsDescending(false, true);

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Apuesta)
                .HasPrecision(18, 2)
                .HasColumnName("apuesta");
            entity.Property(e => e.FechaUtc)
                .HasDefaultValueSql("now()")
                .HasColumnName("fecha_utc");
            entity.Property(e => e.FueGiroGratis).HasColumnName("fue_giro_gratis");
            entity.Property(e => e.GirosGratisGanados).HasColumnName("giros_gratis_ganados");
            entity.Property(e => e.GrillaJson)
                .HasColumnType("jsonb")
                .HasColumnName("grilla_json");
            entity.Property(e => e.JuegoSlotId)
                .HasMaxLength(30)
                .HasColumnName("juego_slot_id");
            entity.Property(e => e.LineasGanadorasJson)
                .HasDefaultValueSql("'[]'::jsonb")
                .HasColumnType("jsonb")
                .HasColumnName("lineas_ganadoras_json");
            entity.Property(e => e.PremioScatter)
                .HasPrecision(18, 2)
                .HasColumnName("premio_scatter");
            entity.Property(e => e.PremioTotal)
                .HasPrecision(18, 2)
                .HasColumnName("premio_total");
            entity.Property(e => e.ScattersEncontrados).HasColumnName("scatters_encontrados");
            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");
            entity.Property(e => e.WildsUsados).HasColumnName("wilds_usados");

            entity.HasOne(d => d.JuegoSlot).WithMany(p => p.Tiradas)
                .HasForeignKey(d => d.JuegoSlotId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_tiradas_juego_slot");

            entity.HasOne(d => d.Usuario).WithMany(p => p.Tiradas)
                .HasForeignKey(d => d.UsuarioId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("fk_tiradas_usuario");
        });

        modelBuilder.Entity<UsuarioGirosGratis>(entity =>
        {
            entity.HasKey(e => new { e.UsuarioId, e.JuegoSlotId }).HasName("pk_usuario_giros_gratis");

            entity.ToTable("usuario_giros_gratis");

            entity.Property(e => e.UsuarioId).HasColumnName("usuario_id");
            entity.Property(e => e.JuegoSlotId)
                .HasMaxLength(30)
                .HasColumnName("juego_slot_id");
            entity.Property(e => e.ActualizadoEnUtc)
                .HasDefaultValueSql("now()")
                .HasColumnName("actualizado_en_utc");
            entity.Property(e => e.ApuestaBase)
                .HasPrecision(18, 2)
                .HasColumnName("apuesta_base");
            entity.Property(e => e.CantidadRestante).HasColumnName("cantidad_restante");

            entity.HasOne(d => d.JuegoSlot).WithMany(p => p.UsuarioGirosGratis)
                .HasForeignKey(d => d.JuegoSlotId)
                .HasConstraintName("fk_giros_gratis_juego_slot");

            entity.HasOne(d => d.Usuario).WithMany(p => p.UsuarioGirosGratis)
                .HasForeignKey(d => d.UsuarioId)
                .HasConstraintName("fk_giros_gratis_usuario");
        });

        modelBuilder.Entity<Usuarios>(entity =>
        {
            entity.HasKey(e => e.Id).HasName("usuarios_pkey");

            entity.ToTable("usuarios");

            entity.HasIndex(e => e.Email, "uq_usuarios_email").IsUnique();

            entity.HasIndex(e => e.NombreUsuario, "uq_usuarios_nombre_usuario").IsUnique();

            entity.Property(e => e.Id)
                .HasDefaultValueSql("gen_random_uuid()")
                .HasColumnName("id");
            entity.Property(e => e.Activo)
                .HasDefaultValue(true)
                .HasColumnName("activo");
            entity.Property(e => e.CreadoEnUtc)
                .HasDefaultValueSql("now()")
                .HasColumnName("creado_en_utc");
            entity.Property(e => e.Email)
                .HasMaxLength(255)
                .HasColumnName("email");
            entity.Property(e => e.NombreUsuario)
                .HasMaxLength(50)
                .HasColumnName("nombre_usuario");
            entity.Property(e => e.PasswordHash).HasColumnName("password_hash");
            entity.Property(e => e.Rol)
                .IsRequired()
                .HasMaxLength(20)
                .HasDefaultValueSql("'Jugador'::character varying")
                .HasColumnName("rol");
            entity.Property(e => e.Saldo)
                .HasPrecision(18, 2)
                .HasDefaultValue(100.00m)
                .HasColumnName("saldo");
            entity.Property(e => e.UltimoBonoUtc).HasColumnName("ultimo_bono_utc");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
