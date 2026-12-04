//! Bootstrap and emergency administration for the pilot.

use std::io::{self, Write};
use std::path::PathBuf;

use anyhow::{bail, Result};
use clap::{Parser, Subcommand};
use jeff_compute_coordinator::db::Db;

#[derive(Parser)]
#[command(name = "jeff-compute-admin", about = "Jeff Compute administration")]
struct Args {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Create the database and the first owner account.
    Init {
        #[arg(long, default_value = "data/compute.db")]
        db: PathBuf,
        #[arg(long)]
        username: String,
    },
    /// Manage accounts.
    User {
        #[command(subcommand)]
        command: UserCommand,
    },
    /// Write a consistent SQLite backup using VACUUM INTO.
    Backup {
        #[arg(long, default_value = "data/compute.db")]
        db: PathBuf,
        #[arg(long)]
        out: PathBuf,
    },
}

#[derive(Subcommand)]
enum UserCommand {
    /// Create a contributor account in pending state.
    Create {
        #[arg(long, default_value = "data/compute.db")]
        db: PathBuf,
        #[arg(long)]
        username: String,
        #[arg(long, default_value = "contributor")]
        role: String,
    },
    /// Approve an existing account.
    Approve {
        #[arg(long, default_value = "data/compute.db")]
        db: PathBuf,
        #[arg(long)]
        username: String,
    },
    /// List accounts.
    List {
        #[arg(long, default_value = "data/compute.db")]
        db: PathBuf,
    },
}

fn main() -> Result<()> {
    match Args::parse().command {
        Command::Init { db, username } => {
            let db = Db::open(db)?;
            if db.count_users()? > 0 {
                bail!("database already has users; refusing to create a second owner");
            }
            let password = read_password_twice()?;
            db.create_user(&username, &password, "admin", "approved")?;
            println!("created owner {username}");
        }
        Command::User { command } => match command {
            UserCommand::Create { db, username, role } => {
                if role != "contributor" && role != "admin" {
                    bail!("role must be contributor or admin");
                }
                let db = Db::open(db)?;
                let password = read_password_twice()?;
                db.create_user_full(&username, &password, &role, "pending", true)?;
                println!("created {role} {username} (pending approval, must change password)");
            }
            UserCommand::Approve { db, username } => {
                let db = Db::open(db)?;
                db.approve_user(&username)?;
                println!("approved {username}");
            }
            UserCommand::List { db } => {
                let db = Db::open(db)?;
                for user in db.list_users()? {
                    println!(
                        "{:<24} {:<12} {:<10} {}",
                        user.username, user.role, user.status, user.created_at
                    );
                }
            }
        },
        Command::Backup { db, out } => {
            let db = Db::open(db)?;
            db.backup(&out)?;
            println!("backup written to {}", out.display());
        }
    }
    Ok(())
}

fn read_password_twice() -> Result<String> {
    let first = read_password("Password: ")?;
    if first.len() < 12 {
        bail!("password must be at least 12 characters");
    }
    let second = read_password("Confirm:  ")?;
    if first != second {
        bail!("passwords do not match");
    }
    Ok(first)
}

fn read_password(prompt: &str) -> Result<String> {
    eprint!("{prompt}");
    io::stderr().flush()?;
    let mut value = String::new();
    io::stdin().read_line(&mut value)?;
    Ok(value.trim_end_matches(['\r', '\n']).to_string())
}
