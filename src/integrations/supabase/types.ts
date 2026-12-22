export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      achievement_catalog: {
        Row: {
          category: string
          icon: string
          id: string
          metric: string
          sort_order: number
          target: number
        }
        ComputedFields: never
        Insert: {
          category: string
          icon?: string
          id: string
          metric: string
          sort_order?: number
          target: number
        }
        Update: {
          category?: string
          icon?: string
          id?: string
          metric?: string
          sort_order?: number
          target?: number
        }
        Relationships: []
      }
      activity_schedule: {
        Row: {
          category_id: string | null
          category_name: string | null
          day: string
          expected: number
          period: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          category_name?: string | null
          day: string
          expected?: number
          period: string
          task_id: string
          user_id: string
        }
        Update: {
          category_id?: string | null
          category_name?: string | null
          day?: string
          expected?: number
          period?: string
          task_id?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_visits: {
        Row: {
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          user_id: string
        }
        Update: {
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          criado_em: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          conteudo: string
          conversation_id: string
          criado_em: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conteudo: string
          conversation_id: string
          criado_em?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          conteudo?: string
          conversation_id?: string
          criado_em?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          acao: string
          contagem: number
          data: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          contagem?: number
          data: string
          user_id: string
        }
        Update: {
          acao?: string
          contagem?: number
          data?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_weekly_reviews: {
        Row: {
          conteudo: NonNullable<Json>
          criado_em: string
          idioma: string
          semana_inicio: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conteudo: NonNullable<Json>
          criado_em?: string
          idioma?: string
          semana_inicio: string
          user_id: string
        }
        Update: {
          conteudo?: NonNullable<Json>
          criado_em?: string
          idioma?: string
          semana_inicio?: string
          user_id?: string
        }
        Relationships: []
      }
      boss_catalog: {
        Row: {
          active: boolean
          id: string
          target: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id: string
          target?: number
        }
        Update: {
          active?: boolean
          id?: string
          target?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          cor: string
          criado_em: string
          emoji: string
          id: string
          nome: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cor?: string
          criado_em?: string
          emoji?: string
          id?: string
          nome: string
          user_id?: string
        }
        Update: {
          cor?: string
          criado_em?: string
          emoji?: string
          id?: string
          nome?: string
          user_id?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          criado_em: string
          id: string
          idem_key: string | null
          motivo: string
          quantidade: number
          ref_id: string | null
          ref_tipo: string | null
          saldo_apos: number
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          idem_key?: string | null
          motivo: string
          quantidade: number
          ref_id?: string | null
          ref_tipo?: string | null
          saldo_apos: number
          tipo: string
          user_id: string
        }
        Update: {
          criado_em?: string
          id?: string
          idem_key?: string | null
          motivo?: string
          quantidade?: number
          ref_id?: string | null
          ref_tipo?: string | null
          saldo_apos?: number
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      comeback_cycles: {
        Row: {
          concluido_em: string | null
          criado_em: string
          data_inicio: string
          id: string
          recompensado: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          criado_em?: string
          data_inicio: string
          id?: string
          recompensado?: boolean
          user_id: string
        }
        Update: {
          concluido_em?: string | null
          criado_em?: string
          data_inicio?: string
          id?: string
          recompensado?: boolean
          user_id?: string
        }
        Relationships: []
      }
      comeback_missions: {
        Row: {
          concluida_em: string | null
          cycle_id: string
          id: string
          ordem: number
          task_id: string | null
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          concluida_em?: string | null
          cycle_id: string
          id?: string
          ordem?: number
          task_id?: string | null
          titulo: string
          user_id: string
        }
        Update: {
          concluida_em?: string | null
          cycle_id?: string
          id?: string
          ordem?: number
          task_id?: string | null
          titulo?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comeback_missions_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "comeback_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comeback_missions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_chests: {
        Row: {
          criado_em: string
          data: string
          moedas: number
          tipo: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data: string
          moedas?: number
          tipo?: string
          user_id: string
          xp?: number
        }
        Update: {
          criado_em?: string
          data?: string
          moedas?: number
          tipo?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
      daily_summaries: {
        Row: {
          bonus: number
          cumprido: boolean
          data: string
          moedas_bonus: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus?: number
          cumprido?: boolean
          data: string
          moedas_bonus?: number
          user_id: string
        }
        Update: {
          bonus?: number
          cumprido?: boolean
          data?: string
          moedas_bonus?: number
          user_id?: string
        }
        Relationships: []
      }
      duo_results: {
        Row: {
          conseguido: boolean
          criado_em: string
          dias_a: number
          dias_b: number
          id: string
          partnership_id: string
          semana_inicio: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          conseguido: boolean
          criado_em?: string
          dias_a: number
          dias_b: number
          id?: string
          partnership_id: string
          semana_inicio: string
          user_a: string
          user_b: string
        }
        Update: {
          conseguido?: boolean
          criado_em?: string
          dias_a?: number
          dias_b?: number
          id?: string
          partnership_id?: string
          semana_inicio?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "duo_results_partnership_id_fkey"
            columns: ["partnership_id"]
            isOneToOne: false
            referencedRelation: "partnerships"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          enabled: boolean
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          key: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      feed_events: {
        Row: {
          criado_em: string
          dados: NonNullable<Json>
          id: string
          ref: string | null
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          ref?: string | null
          tipo: string
          user_id: string
        }
        Update: {
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          ref?: string | null
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      feed_reactions: {
        Row: {
          criado_em: string
          emoji: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          emoji: string
          event_id: string
          user_id?: string
        }
        Update: {
          criado_em?: string
          emoji?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reactions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "feed_events"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          criado_em: string
          estado: string
          id: string
          requester_id: string
          respondido_em: string | null
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          criado_em?: string
          estado?: string
          id?: string
          requester_id: string
          respondido_em?: string | null
        }
        Update: {
          addressee_id?: string
          criado_em?: string
          estado?: string
          id?: string
          requester_id?: string
          respondido_em?: string | null
        }
        Relationships: []
      }
      goal_milestones: {
        Row: {
          concluido: boolean
          concluido_em: string | null
          criado_em: string
          goal_id: string
          id: string
          ordem: number
          titulo: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          concluido?: boolean
          concluido_em?: string | null
          criado_em?: string
          goal_id: string
          id?: string
          ordem?: number
          titulo: string
          user_id?: string
          xp?: number
        }
        Update: {
          concluido?: boolean
          concluido_em?: string | null
          criado_em?: string
          goal_id?: string
          id?: string
          ordem?: number
          titulo?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "goal_milestones_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          category_id: string | null
          concluido_em: string | null
          criado_em: string
          descricao: string | null
          estado: Database["public"]["Enums"]["goal_estado"]
          id: string
          modo_progresso: Database["public"]["Enums"]["goal_modo"]
          prazo: string | null
          tamanho: Database["public"]["Enums"]["goal_tamanho"]
          titulo: string
          unidade: string | null
          user_id: string
          valor_alvo: number | null
          valor_atual: number
          xp_conclusao: number
          xp_total: number
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          concluido_em?: string | null
          criado_em?: string
          descricao?: string | null
          estado?: Database["public"]["Enums"]["goal_estado"]
          id?: string
          modo_progresso?: Database["public"]["Enums"]["goal_modo"]
          prazo?: string | null
          tamanho?: Database["public"]["Enums"]["goal_tamanho"]
          titulo: string
          unidade?: string | null
          user_id?: string
          valor_alvo?: number | null
          valor_atual?: number
          xp_conclusao?: number
          xp_total?: number
        }
        Update: {
          category_id?: string | null
          concluido_em?: string | null
          criado_em?: string
          descricao?: string | null
          estado?: Database["public"]["Enums"]["goal_estado"]
          id?: string
          modo_progresso?: Database["public"]["Enums"]["goal_modo"]
          prazo?: string | null
          tamanho?: Database["public"]["Enums"]["goal_tamanho"]
          titulo?: string
          unidade?: string | null
          user_id?: string
          valor_alvo?: number | null
          valor_atual?: number
          xp_conclusao?: number
          xp_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "goals_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      life_rewards: {
        Row: {
          criado_em: string
          desbloqueada_em: string | null
          descricao: string | null
          id: string
          nivel_necessario: number
          resgatada_em: string | null
          titulo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          desbloqueada_em?: string | null
          descricao?: string | null
          id?: string
          nivel_necessario: number
          resgatada_em?: string | null
          titulo: string
          user_id?: string
        }
        Update: {
          criado_em?: string
          desbloqueada_em?: string | null
          descricao?: string | null
          id?: string
          nivel_necessario?: number
          resgatada_em?: string | null
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          data: string
          enviada_em: string
          id: string
          referencia: string
          tipo: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          data: string
          enviada_em?: string
          id?: string
          referencia?: string
          tipo: string
          user_id: string
        }
        Update: {
          data?: string
          enviada_em?: string
          id?: string
          referencia?: string
          tipo?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          alerta_noite: boolean
          amizades: boolean
          ativo: boolean
          atualizado_em: string
          empurroes: boolean
          hora_alerta_noite: string
          hora_resumo_manha: string
          lembrete_tarefas: boolean
          metas_objetivos: boolean
          regresso: boolean
          resumo_manha: boolean
          resumo_semana: boolean
          revisao_semanal: boolean
          silencio_fim: string
          silencio_inicio: string
          streak_congelamentos: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alerta_noite?: boolean
          amizades?: boolean
          ativo?: boolean
          atualizado_em?: string
          empurroes?: boolean
          hora_alerta_noite?: string
          hora_resumo_manha?: string
          lembrete_tarefas?: boolean
          metas_objetivos?: boolean
          regresso?: boolean
          resumo_manha?: boolean
          resumo_semana?: boolean
          revisao_semanal?: boolean
          silencio_fim?: string
          silencio_inicio?: string
          streak_congelamentos?: boolean
          user_id?: string
        }
        Update: {
          alerta_noite?: boolean
          amizades?: boolean
          ativo?: boolean
          atualizado_em?: string
          empurroes?: boolean
          hora_alerta_noite?: string
          hora_resumo_manha?: string
          lembrete_tarefas?: boolean
          metas_objetivos?: boolean
          regresso?: boolean
          resumo_manha?: boolean
          resumo_semana?: boolean
          revisao_semanal?: boolean
          silencio_fim?: string
          silencio_inicio?: string
          streak_congelamentos?: boolean
          user_id?: string
        }
        Relationships: []
      }
      nudges: {
        Row: {
          criado_em: string
          from_user: string
          id: string
          tipo: string
          to_user: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          from_user: string
          id?: string
          tipo: string
          to_user: string
        }
        Update: {
          criado_em?: string
          from_user?: string
          id?: string
          tipo?: string
          to_user?: string
        }
        Relationships: []
      }
      partnerships: {
        Row: {
          aceite_em: string | null
          criado_em: string
          estado: string
          id: string
          terminada_em: string | null
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          aceite_em?: string | null
          criado_em?: string
          estado?: string
          id?: string
          terminada_em?: string | null
          user_a: string
          user_b: string
        }
        Update: {
          aceite_em?: string | null
          criado_em?: string
          estado?: string
          id?: string
          terminada_em?: string | null
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string
          congelamentos: number
          congelamentos_mes: string | null
          criado_em: string
          equipados: NonNullable<Json>
          freeze_dia: string | null
          freeze_streak: number
          fuso_horario: string
          ia_consentimento: boolean
          ia_consentimento_em: string | null
          id: string
          idioma: string
          minimo_streak: number
          moedas: number
          mostrar_nos_rankings: boolean
          nivel: number
          nome: string
          onboarded: boolean
          streak_atual: number
          streak_recorde: number
          ultima_semana_vista: string | null
          ultimo_acesso: string | null
          ultimo_dia_avaliado: string | null
          ultimo_dia_completo: string | null
          username: string | null
          visibilidade_perfil: string
          xp_total: number
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          congelamentos?: number
          congelamentos_mes?: string | null
          criado_em?: string
          equipados?: NonNullable<Json>
          freeze_dia?: string | null
          freeze_streak?: number
          fuso_horario?: string
          ia_consentimento?: boolean
          ia_consentimento_em?: string | null
          id: string
          idioma?: string
          minimo_streak?: number
          moedas?: number
          mostrar_nos_rankings?: boolean
          nivel?: number
          nome?: string
          onboarded?: boolean
          streak_atual?: number
          streak_recorde?: number
          ultima_semana_vista?: string | null
          ultimo_acesso?: string | null
          ultimo_dia_avaliado?: string | null
          ultimo_dia_completo?: string | null
          username?: string | null
          visibilidade_perfil?: string
          xp_total?: number
        }
        Update: {
          avatar?: string
          congelamentos?: number
          congelamentos_mes?: string | null
          criado_em?: string
          equipados?: NonNullable<Json>
          freeze_dia?: string | null
          freeze_streak?: number
          fuso_horario?: string
          ia_consentimento?: boolean
          ia_consentimento_em?: string | null
          id?: string
          idioma?: string
          minimo_streak?: number
          moedas?: number
          mostrar_nos_rankings?: boolean
          nivel?: number
          nome?: string
          onboarded?: boolean
          streak_atual?: number
          streak_recorde?: number
          ultima_semana_vista?: string | null
          ultimo_acesso?: string | null
          ultimo_dia_avaliado?: string | null
          ultimo_dia_completo?: string | null
          username?: string | null
          visibilidade_perfil?: string
          xp_total?: number
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          criado_em: string
          endpoint: string
          id: string
          p256dh: string
          ultimo_sucesso: string | null
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          criado_em?: string
          endpoint: string
          id?: string
          p256dh: string
          ultimo_sucesso?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Update: {
          auth?: string
          criado_em?: string
          endpoint?: string
          id?: string
          p256dh?: string
          ultimo_sucesso?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          animada: boolean
          ativo: boolean
          categoria: string
          config: NonNullable<Json>
          criado_em: string
          id: string
          nivel_minimo: number | null
          ordem: number
          permanente: boolean
          preco: number
          preview: string
          raridade: string
        }
        ComputedFields: never
        Insert: {
          animada?: boolean
          ativo?: boolean
          categoria: string
          config?: NonNullable<Json>
          criado_em?: string
          id: string
          nivel_minimo?: number | null
          ordem?: number
          permanente?: boolean
          preco: number
          preview: string
          raridade?: string
        }
        Update: {
          animada?: boolean
          ativo?: boolean
          categoria?: string
          config?: NonNullable<Json>
          criado_em?: string
          id?: string
          nivel_minimo?: number | null
          ordem?: number
          permanente?: boolean
          preco?: number
          preview?: string
          raridade?: string
        }
        Relationships: []
      }
      streak_freezes: {
        Row: {
          criado_em: string
          data: string
          streak_protegida: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          data: string
          streak_protegida: number
          user_id: string
        }
        Update: {
          criado_em?: string
          data?: string
          streak_protegida?: number
          user_id?: string
        }
        Relationships: []
      }
      task_completions: {
        Row: {
          bonus_xp: number
          criado_em: string
          data: string
          id: string
          moedas_ganhas: number
          task_id: string
          user_id: string
          xp_ganho: number
        }
        ComputedFields: never
        Insert: {
          bonus_xp?: number
          criado_em?: string
          data: string
          id?: string
          moedas_ganhas?: number
          task_id: string
          user_id: string
          xp_ganho: number
        }
        Update: {
          bonus_xp?: number
          criado_em?: string
          data?: string
          id?: string
          moedas_ganhas?: number
          task_id?: string
          user_id?: string
          xp_ganho?: number
        }
        Relationships: [
          {
            foreignKeyName: "task_completions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          ativa: boolean
          category_id: string | null
          criado_em: string
          data_agendada: string | null
          descricao: string | null
          dias_da_semana: number[]
          dias_do_mes: number[]
          dificuldade: Database["public"]["Enums"]["dificuldade"]
          goal_id: string | null
          hora_agendada: string | null
          hora_lembrete: string | null
          id: string
          meta_vezes: number
          modo_recorrencia: Database["public"]["Enums"]["modo_recorrencia"]
          tipo_periodo: Database["public"]["Enums"]["tipo_periodo"]
          titulo: string
          user_id: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          category_id?: string | null
          criado_em?: string
          data_agendada?: string | null
          descricao?: string | null
          dias_da_semana?: number[]
          dias_do_mes?: number[]
          dificuldade?: Database["public"]["Enums"]["dificuldade"]
          goal_id?: string | null
          hora_agendada?: string | null
          hora_lembrete?: string | null
          id?: string
          meta_vezes?: number
          modo_recorrencia?: Database["public"]["Enums"]["modo_recorrencia"]
          tipo_periodo?: Database["public"]["Enums"]["tipo_periodo"]
          titulo: string
          user_id?: string
          xp?: number
        }
        Update: {
          ativa?: boolean
          category_id?: string | null
          criado_em?: string
          data_agendada?: string | null
          descricao?: string | null
          dias_da_semana?: number[]
          dias_do_mes?: number[]
          dificuldade?: Database["public"]["Enums"]["dificuldade"]
          goal_id?: string | null
          hora_agendada?: string | null
          hora_lembrete?: string | null
          id?: string
          meta_vezes?: number
          modo_recorrencia?: Database["public"]["Enums"]["modo_recorrencia"]
          tipo_periodo?: Database["public"]["Enums"]["tipo_periodo"]
          titulo?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "tasks_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          seen_at: string | null
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          seen_at?: string | null
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          seen_at?: string | null
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievement_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      user_items: {
        Row: {
          criado_em: string
          item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          item_id: string
          user_id: string
        }
        Update: {
          criado_em?: string
          item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_items_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_boss_runs: {
        Row: {
          boss_id: string
          defeated_at: string | null
          reward_coins: number
          reward_xp: number
          seen_at: string | null
          target: number
          user_id: string
          week: string
        }
        ComputedFields: never
        Insert: {
          boss_id: string
          defeated_at?: string | null
          reward_coins?: number
          reward_xp?: number
          seen_at?: string | null
          target?: number
          user_id: string
          week: string
        }
        Update: {
          boss_id?: string
          defeated_at?: string | null
          reward_coins?: number
          reward_xp?: number
          seen_at?: string | null
          target?: number
          user_id?: string
          week?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_boss_runs_boss_id_fkey"
            columns: ["boss_id"]
            isOneToOne: false
            referencedRelation: "boss_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_reviews: {
        Row: {
          obstacle: string
          priority: string
          updated_at: string
          user_id: string
          victory: string
          week: string
        }
        ComputedFields: never
        Insert: {
          obstacle?: string
          priority?: string
          updated_at?: string
          user_id?: string
          victory?: string
          week: string
        }
        Update: {
          obstacle?: string
          priority?: string
          updated_at?: string
          user_id?: string
          victory?: string
          week?: string
        }
        Relationships: []
      }
      weekly_rewards: {
        Row: {
          criado_em: string
          lugar: number
          moedas: number
          participantes: number
          semana_inicio: string
          user_id: string
          visto_em: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          lugar: number
          moedas: number
          participantes: number
          semana_inicio: string
          user_id: string
          visto_em?: string | null
        }
        Update: {
          criado_em?: string
          lugar?: number
          moedas?: number
          participantes?: number
          semana_inicio?: string
          user_id?: string
          visto_em?: string | null
        }
        Relationships: []
      }
      xp_activity: {
        Row: {
          day: string
          delta: number
          historical: boolean
          id: string
          recorded_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          delta: number
          historical?: boolean
          id?: string
          recorded_at?: string
          user_id: string
        }
        Update: {
          day?: string
          delta?: number
          historical?: boolean
          id?: string
          recorded_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ack_weekly_reward: { Args: { _week: string }; Returns: undefined }
      add_coins: {
        Args: {
          _delta: number
          _key: string
          _motivo: string
          _ref_id: string
          _ref_tipo: string
          _tipo: string
          _uid: string
        }
        Returns: number
      }
      ai_consume: { Args: { _acao: string; _uid: string }; Returns: number }
      ai_context: { Args: { _uid: string }; Returns: Json }
      ai_limits: { Args: Record<PropertyKey, never>; Returns: Json }
      ai_period: { Args: { _acao: string }; Returns: string }
      ai_refund: { Args: { _acao: string; _uid: string }; Returns: undefined }
      ai_status: { Args: Record<PropertyKey, never>; Returns: Json }
      apply_xp: { Args: { _delta: number; _uid: string }; Returns: Json }
      block_user: { Args: { _user: string }; Returns: undefined }
      blocked_between: { Args: { _a: string; _b: string }; Returns: boolean }
      buy_item: { Args: { _item: string }; Returns: Json }
      cancel_friend_request: { Args: { _id: string }; Returns: undefined }
      claim_notification: {
        Args: { _dia: string; _ref: string; _tipo: string; _uid: string }
        Returns: boolean
      }
      coins_for: {
        Args: { _d: Database["public"]["Enums"]["dificuldade"] }
        Returns: number
      }
      complete_comeback_mission: { Args: { _id: string }; Returns: Json }
      cosmetic_price: { Args: { _r: string }; Returns: number }
      duo_settle: { Args: { _uid: string }; Returns: undefined }
      end_partnership: { Args: { _id: string }; Returns: undefined }
      end_partnerships_between: {
        Args: { _a: string; _b: string }
        Returns: undefined
      }
      equip_cosmetic: { Args: { _slug: string }; Returns: Json }
      equip_item: { Args: { _item: string; _on: boolean }; Returns: Json }
      feature_on: { Args: { _key: string }; Returns: boolean }
      friend_profile: { Args: { _user: string }; Returns: Json }
      friends_between: { Args: { _a: string; _b: string }; Returns: boolean }
      get_feed: { Args: Record<PropertyKey, never>; Returns: Json }
      goal_check_completion: { Args: { _goal: string }; Returns: number }
      goal_recalc_milestones: { Args: { _goal: string }; Returns: undefined }
      goal_xp_for: {
        Args: { _t: Database["public"]["Enums"]["goal_tamanho"] }
        Returns: number
      }
      in_quiet_hours: {
        Args: { _end: string; _start: string; _t: string }
        Returns: boolean
      }
      invite_partner: { Args: { _user: string }; Returns: undefined }
      is_month_day: { Args: { _d: string; _days: number[] }; Returns: boolean }
      is_my_friend: { Args: { _other: string }; Returns: boolean }
      leaderboard: {
        Args: { _metric?: string; _offset?: number }
        Returns: Json
      }
      level_from_xp: { Args: { _xp: number }; Returns: number }
      lisbon_day_start: { Args: Record<PropertyKey, never>; Returns: string }
      lisbon_week: { Args: { _offset?: number }; Returns: string }
      local_today: { Args: { _tz: string }; Returns: string }
      mini_card: { Args: { _uid: string }; Returns: Json }
      my_friends: { Args: Record<PropertyKey, never>; Returns: Json }
      my_partner: { Args: { _uid: string }; Returns: string }
      notifications_due: {
        Args: { _now?: string }
        Returns: {
          dia: string
          idioma: string
          payload: Json
          referencia: string
          tipo: string
          user_id: string
        }[]
      }
      one_off_day_met: {
        Args: { _d: string; _min: number; _tz: string; _uid: string }
        Returns: boolean
      }
      open_daily_chest: { Args: Record<PropertyKey, never>; Returns: Json }
      partner_status: { Args: Record<PropertyKey, never>; Returns: Json }
      period_days: {
        Args: { _from: string; _to: string }
        Returns: {
          cumprido: boolean
          dia: string
          done: number
          due: number
          xp: number
        }[]
      }
      phase4_achievements: { Args: Record<PropertyKey, never>; Returns: Json }
      phase4_ack: {
        Args: { _achievements: string[]; _bosses: string[] }
        Returns: undefined
      }
      phase4_boss: { Args: { _uid: string }; Returns: undefined }
      phase4_boss_history: { Args: Record<PropertyKey, never>; Returns: Json }
      phase4_metrics: { Args: { _uid: string }; Returns: Json }
      phase4_stats: { Args: { _from: string; _to: string }; Returns: Json }
      phase4_sync: { Args: Record<PropertyKey, never>; Returns: Json }
      phase4_unlock: { Args: { _uid: string }; Returns: undefined }
      purchase_cosmetic: { Args: { _slug: string }; Returns: Json }
      redeem_life_reward: {
        Args: { _id: string; _redeemed?: boolean }
        Returns: undefined
      }
      relation_with: { Args: { _other: string; _uid: string }; Returns: string }
      remove_friend: { Args: { _user: string }; Returns: undefined }
      respond_friend_request: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      respond_partner: {
        Args: { _accept: boolean; _id: string }
        Returns: undefined
      }
      search_users: { Args: { _q: string }; Returns: Json }
      send_friend_request: { Args: { _username: string }; Returns: Json }
      send_nudge: { Args: { _tipo: string }; Returns: Json }
      set_ai_consent: {
        Args: { _delete_history?: boolean; _on: boolean }
        Returns: undefined
      }
      set_feature_flags: { Args: { _flags: Json }; Returns: undefined }
      set_goal_archived: {
        Args: { _archived: boolean; _goal: string }
        Returns: undefined
      }
      set_goal_value: { Args: { _goal: string; _valor: number }; Returns: Json }
      set_username: { Args: { _u: string }; Returns: Json }
      settle_weekly_reward: { Args: { _uid: string }; Returns: undefined }
      social_card: { Args: { _uid: string }; Returns: Json }
      social_notifications_due: {
        Args: { _now?: string }
        Returns: {
          dia: string
          idioma: string
          payload: Json
          referencia: string
          tipo: string
          user_id: string
        }[]
      }
      social_sync: { Args: Record<PropertyKey, never>; Returns: Json }
      start_comeback: { Args: Record<PropertyKey, never>; Returns: string }
      sync_streak: { Args: Record<PropertyKey, never>; Returns: Json }
      tasks_done_count: { Args: { _d: string; _uid: string }; Returns: number }
      tasks_due_count: {
        Args: { _d: string; _tz: string; _uid: string }
        Returns: number
      }
      toggle_milestone: { Args: { _id: string }; Returns: Json }
      toggle_task: { Args: { _task_id: string }; Returns: Json }
      touch_last_access: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      unblock_user: { Args: { _user: string }; Returns: undefined }
      unequip_cosmetic: { Args: { _tipo: string }; Returns: Json }
      use_streak_freeze: { Args: Record<PropertyKey, never>; Returns: Json }
      user_by_username: { Args: { _u: string }; Returns: Json }
      username_available: { Args: { _u: string }; Returns: boolean }
      week_start: { Args: { _d: string }; Returns: string }
      xp_for: {
        Args: { _d: Database["public"]["Enums"]["dificuldade"] }
        Returns: number
      }
    }
    Enums: {
      dificuldade: "facil" | "media" | "dificil" | "epica"
      goal_estado: "ativo" | "concluido" | "arquivado"
      goal_modo: "marcos" | "numerico"
      goal_tamanho: "pequeno" | "medio" | "grande" | "epico"
      modo_recorrencia: "dias_fixos" | "x_por_periodo" | "dia_do_mes"
      tipo_periodo: "diaria" | "semanal" | "mensal" | "unica"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      dificuldade: ["facil", "media", "dificil", "epica"],
      goal_estado: ["ativo", "concluido", "arquivado"],
      goal_modo: ["marcos", "numerico"],
      goal_tamanho: ["pequeno", "medio", "grande", "epico"],
      modo_recorrencia: ["dias_fixos", "x_por_periodo", "dia_do_mes"],
      tipo_periodo: ["diaria", "semanal", "mensal", "unica"],
    },
  },
} as const
