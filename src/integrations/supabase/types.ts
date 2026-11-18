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
      boss_catalog: {
        Row: {
          active: boolean
          id: string
          target: number
        }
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
      profiles: {
        Row: {
          avatar: string
          congelamentos: number
          congelamentos_mes: string | null
          criado_em: string
          equipados: Json
          freeze_dia: string | null
          freeze_streak: number
          fuso_horario: string
          id: string
          idioma: string
          minimo_streak: number
          moedas: number
          nivel: number
          nome: string
          onboarded: boolean
          streak_atual: number
          streak_recorde: number
          ultima_semana_vista: string | null
          ultimo_dia_avaliado: string | null
          ultimo_dia_completo: string | null
          xp_total: number
        }
        Insert: {
          avatar?: string
          congelamentos?: number
          congelamentos_mes?: string | null
          criado_em?: string
          equipados?: Json
          freeze_dia?: string | null
          freeze_streak?: number
          fuso_horario?: string
          id: string
          idioma?: string
          minimo_streak?: number
          moedas?: number
          nivel?: number
          nome?: string
          onboarded?: boolean
          streak_atual?: number
          streak_recorde?: number
          ultima_semana_vista?: string | null
          ultimo_dia_avaliado?: string | null
          ultimo_dia_completo?: string | null
          xp_total?: number
        }
        Update: {
          avatar?: string
          congelamentos?: number
          congelamentos_mes?: string | null
          criado_em?: string
          equipados?: Json
          freeze_dia?: string | null
          freeze_streak?: number
          fuso_horario?: string
          id?: string
          idioma?: string
          minimo_streak?: number
          moedas?: number
          nivel?: number
          nome?: string
          onboarded?: boolean
          streak_atual?: number
          streak_recorde?: number
          ultima_semana_vista?: string | null
          ultimo_dia_avaliado?: string | null
          ultimo_dia_completo?: string | null
          xp_total?: number
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          ativo: boolean
          categoria: string
          id: string
          ordem: number
          permanente: boolean
          preco: number
          preview: string
        }
        Insert: {
          ativo?: boolean
          categoria: string
          id: string
          ordem?: number
          permanente?: boolean
          preco: number
          preview: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          id?: string
          ordem?: number
          permanente?: boolean
          preco?: number
          preview?: string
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
          descricao: string | null
          dias_da_semana: number[]
          dias_do_mes: number[]
          dificuldade: Database["public"]["Enums"]["dificuldade"]
          goal_id: string | null
          hora_lembrete: string | null
          id: string
          meta_vezes: number
          modo_recorrencia: Database["public"]["Enums"]["modo_recorrencia"]
          tipo_periodo: Database["public"]["Enums"]["tipo_periodo"]
          titulo: string
          user_id: string
          xp: number
        }
        Insert: {
          ativa?: boolean
          category_id?: string | null
          criado_em?: string
          descricao?: string | null
          dias_da_semana?: number[]
          dias_do_mes?: number[]
          dificuldade?: Database["public"]["Enums"]["dificuldade"]
          goal_id?: string | null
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
          descricao?: string | null
          dias_da_semana?: number[]
          dias_do_mes?: number[]
          dificuldade?: Database["public"]["Enums"]["dificuldade"]
          goal_id?: string | null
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
      xp_activity: {
        Row: {
          day: string
          delta: number
          historical: boolean
          id: string
          recorded_at: string
          user_id: string
        }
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
      apply_xp: { Args: { _delta: number; _uid: string }; Returns: Json }
      buy_item: { Args: { _item: string }; Returns: Json }
      coins_for: {
        Args: { _d: Database["public"]["Enums"]["dificuldade"] }
        Returns: number
      }
      complete_comeback_mission: { Args: { _id: string }; Returns: Json }
      equip_item: { Args: { _item: string; _on: boolean }; Returns: Json }
      goal_check_completion: { Args: { _goal: string }; Returns: number }
      goal_recalc_milestones: { Args: { _goal: string }; Returns: undefined }
      goal_xp_for: {
        Args: { _t: Database["public"]["Enums"]["goal_tamanho"] }
        Returns: number
      }
      is_month_day: { Args: { _d: string; _days: number[] }; Returns: boolean }
      level_from_xp: { Args: { _xp: number }; Returns: number }
      local_today: { Args: { _tz: string }; Returns: string }
      open_daily_chest: { Args: never; Returns: Json }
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
      phase4_achievements: { Args: never; Returns: Json }
      phase4_ack: {
        Args: { _achievements: string[]; _bosses: string[] }
        Returns: undefined
      }
      phase4_boss: { Args: { _uid: string }; Returns: undefined }
      phase4_boss_history: { Args: never; Returns: Json }
      phase4_metrics: { Args: { _uid: string }; Returns: Json }
      phase4_stats: { Args: { _from: string; _to: string }; Returns: Json }
      phase4_sync: { Args: never; Returns: Json }
      phase4_unlock: { Args: { _uid: string }; Returns: undefined }
      redeem_life_reward: {
        Args: { _id: string; _redeemed?: boolean }
        Returns: undefined
      }
      set_goal_archived: {
        Args: { _archived: boolean; _goal: string }
        Returns: undefined
      }
      set_goal_value: { Args: { _goal: string; _valor: number }; Returns: Json }
      start_comeback: { Args: never; Returns: string }
      sync_streak: { Args: never; Returns: Json }
      tasks_due_count: {
        Args: { _d: string; _tz: string; _uid: string }
        Returns: number
      }
      toggle_milestone: { Args: { _id: string }; Returns: Json }
      toggle_task: { Args: { _task_id: string }; Returns: Json }
      use_streak_freeze: { Args: never; Returns: Json }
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
      tipo_periodo: "diaria" | "semanal" | "mensal"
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
      tipo_periodo: ["diaria", "semanal", "mensal"],
    },
  },
} as const
